"""The accounts and the login sessions in the database.

The cookie has a random token. The database has only the sha256 hash of the token.
"""

import hashlib
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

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


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def find_account(session: Session, email: str) -> Account | None:
    """The member or the moderator with this email (lower case), or None."""
    # PostgreSQL text cannot have a NUL character, so such an email is unknown.
    if "\x00" in email:
        return None
    member = session.execute(
        select(Member, Shelter.slug)
        .join(Shelter, Member.shelter_id == Shelter.id)
        .where(Member.email == email)
    ).first()
    if member is not None:
        me = Me(email=email, role="shelter_member", shelter_id=member.slug)
        return Account(me, member.Member.password_hash, member_id=member.Member.id)
    moderator = session.scalar(select(Moderator).where(Moderator.email == email))
    if moderator is None:
        return None
    me = Me(email=email, role="moderator", shelter_id=None)
    return Account(me, moderator.password_hash, moderator_id=moderator.id)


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
        moderator = session.get_one(Moderator, found.moderator_id)
        return Me(email=moderator.email, role="moderator", shelter_id=None)
    member = session.get_one(Member, found.member_id)
    shelter = session.get_one(Shelter, member.shelter_id)
    return Me(email=member.email, role="shelter_member", shelter_id=shelter.slug)


def end(session: Session, token: str) -> None:
    session.execute(delete(LoginSession).where(LoginSession.token_hash == token_hash(token)))
    session.commit()
