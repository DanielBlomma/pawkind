"""The accounts and the login sessions in the database.

The cookie has a random token. The database has only the sha256 hash of the token.
"""

import hashlib
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from fastapi import Response
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.auth.schemas import Me
from app.db.models import (
    AuditEvent,
    DecisionReason,
    Donor,
    LoginSession,
    Member,
    Moderator,
    Shelter,
)

COOKIE = "pawkind_session"
LIFETIME = timedelta(hours=12)


@dataclass(frozen=True)
class Account:
    """An account with its password hash, for the login only."""

    me: Me
    password_hash: str
    member_id: uuid.UUID | None = None
    moderator_id: uuid.UUID | None = None
    donor_id: uuid.UUID | None = None


def rejection_reason(session: Session, shelter: Shelter) -> str | None:
    """The reason of the newest rejection of a rejected shelter (B-26), else None."""
    if shelter.review_status != "rejected":
        return None
    return session.scalar(
        select(DecisionReason.reason)
        .join(AuditEvent, DecisionReason.audit_event_id == AuditEvent.id)
        .where(AuditEvent.action == "shelter.reject", AuditEvent.target_id == shelter.id)
        .order_by(AuditEvent.created_at.desc(), AuditEvent.id.desc())
        .limit(1)
    )


def member_me(session: Session, member: Member, shelter: Shelter) -> Me:
    return Me(
        email=member.email,
        role="shelter_member",
        shelter_id=shelter.slug,
        shelter_name=shelter.name,
        shelter_place=shelter.location,
        shelter_status=shelter.review_status,  # type: ignore[arg-type]
        shelter_reason=rejection_reason(session, shelter),
    )


def other_me(account: Moderator | Donor) -> Me:
    """The moderator or a donor: an account with no shelter."""
    return Me(
        email=account.email,
        role="moderator" if isinstance(account, Moderator) else "donor",
        shelter_id=None,
        shelter_name=None,
        shelter_place=None,
        shelter_status=None,
        shelter_reason=None,
    )


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def find_account(session: Session, email: str) -> Account | None:
    """The member, the moderator or the donor with this email (lower case), or None."""
    # PostgreSQL text cannot have a NUL character, so such an email is unknown.
    if "\x00" in email:
        return None
    found = session.execute(
        select(Member, Shelter)
        .join(Shelter, Member.shelter_id == Shelter.id)
        .where(Member.email == email)
    ).first()
    if found is not None:
        member = found.Member
        me = member_me(session, member, found.Shelter)
        return Account(me, member.password_hash, member_id=member.id)
    moderator = session.scalar(select(Moderator).where(Moderator.email == email))
    if moderator is not None:
        return Account(other_me(moderator), moderator.password_hash, moderator_id=moderator.id)
    donor = session.scalar(select(Donor).where(Donor.email == email))
    if donor is None:
        return None
    return Account(other_me(donor), donor.password_hash, donor_id=donor.id)


def start(session: Session, account: Account) -> str:
    """Record a new login session and give its token. Expired sessions go away."""
    token = secrets.token_urlsafe(32)
    session.execute(delete(LoginSession).where(LoginSession.expires_at <= func.now()))
    session.add(
        LoginSession(
            token_hash=token_hash(token),
            member_id=account.member_id,
            moderator_id=account.moderator_id,
            donor_id=account.donor_id,
            expires_at=datetime.now(UTC) + LIFETIME,
        )
    )
    session.commit()
    return token


def me_of(session: Session, token: str) -> Me | None:
    """The account of a session that is not expired, or None."""
    found = session.scalar(
        select(LoginSession).where(
            LoginSession.token_hash == token_hash(token), LoginSession.expires_at > func.now()
        )
    )
    if found is None:
        return None
    if found.moderator_id is not None:
        return other_me(session.get_one(Moderator, found.moderator_id))
    if found.donor_id is not None:
        return other_me(session.get_one(Donor, found.donor_id))
    member = session.get_one(Member, found.member_id)
    return member_me(session, member, session.get_one(Shelter, member.shelter_id))


def set_cookie(response: Response, token: str) -> None:
    """The session cookie of a login or a sign-up."""
    response.set_cookie(
        COOKIE,
        token,
        max_age=int(LIFETIME.total_seconds()),
        httponly=True,
        secure=True,
        samesite="lax",
    )


def end(session: Session, token: str) -> None:
    session.execute(delete(LoginSession).where(LoginSession.token_hash == token_hash(token)))
    session.commit()
