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
from app.db.models import LoginSession, Member, Moderator, Shelter

COOKIE = "pawkind_session"
LIFETIME = timedelta(hours=12)


@dataclass(frozen=True)
class Account:
    """An account with its password hash, for the login only."""

    me: Me
    password_hash: str
    member_id: uuid.UUID | None = None
    moderator_id: uuid.UUID | None = None


def member_me(member: Member, shelter: Shelter) -> Me:
    return Me(
        email=member.email,
        role="shelter_member",
        shelter_id=shelter.slug,
        shelter_name=shelter.name,
        shelter_status=shelter.review_status,  # type: ignore[arg-type]
    )


def moderator_me(moderator: Moderator) -> Me:
    return Me(
        email=moderator.email,
        role="moderator",
        shelter_id=None,
        shelter_name=None,
        shelter_status=None,
    )


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def find_account(session: Session, email: str) -> Account | None:
    """The member or the moderator with this email (lower case), or None."""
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
        return Account(member_me(member, found.Shelter), member.password_hash, member_id=member.id)
    moderator = session.scalar(select(Moderator).where(Moderator.email == email))
    if moderator is None:
        return None
    return Account(moderator_me(moderator), moderator.password_hash, moderator_id=moderator.id)


def start(session: Session, account: Account) -> str:
    """Record a new login session and give its token. Expired sessions go away."""
    token = secrets.token_urlsafe(32)
    session.execute(delete(LoginSession).where(LoginSession.expires_at <= func.now()))
    session.add(
        LoginSession(
            token_hash=token_hash(token),
            member_id=account.member_id,
            moderator_id=account.moderator_id,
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
        return moderator_me(session.get_one(Moderator, found.moderator_id))
    member = session.get_one(Member, found.member_id)
    return member_me(member, session.get_one(Shelter, member.shelter_id))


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
