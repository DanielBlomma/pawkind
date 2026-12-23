"""Make the account of a shelter member or of the moderator, and a new shelter of a sign-up."""

import re
import secrets
import unicodedata

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth.passwords import hash_password
from app.db.models import Donor, Member, Moderator, Shelter


class AccountError(Exception):
    """The account cannot be made. The message is for the person who runs the command."""


def lock_free_email(session: Session, email: str) -> None:
    """Raise AccountError when a member, the moderator or a donor has the email (lower case).

    Call it in a transaction: the lock on the email stays until the commit.
    """
    # One email in two transactions at the same time: the second waits for the first to commit.
    session.execute(select(func.pg_advisory_xact_lock(func.hashtextextended(email, 0))))
    for model in (Member, Moderator, Donor):
        if session.scalar(select(model.id).where(model.email == email)):
            raise AccountError(f"An account with the email {email} exists.")


def make_donor(session: Session, email: str, password: str) -> None:
    """A donor account (B-119). It is active at once: a donor needs no review."""
    lock_free_email(session, email)
    session.add(Donor(email=email, password_hash=hash_password(password)))


def make_account(session: Session, email: str, password: str, shelter_slug: str | None) -> None:
    """A member of the shelter with this slug, or the moderator when the slug is None.

    The email must be in lower case, and no account can have it. Call it in a transaction.
    """
    lock_free_email(session, email)
    if shelter_slug is None:
        session.add(Moderator(email=email, password_hash=hash_password(password)))
        return
    shelter = session.scalar(select(Shelter).where(Shelter.slug == shelter_slug))
    if shelter is None:
        raise AccountError(f"No shelter has the id {shelter_slug}.")
    session.add(
        Member(
            shelter_id=shelter.id,
            email=email,
            role="shelter_member",
            password_hash=hash_password(password),
        )
    )


def new_slug(name: str, fallback: str = "shelter") -> str:
    """The id of a new shelter or campaign: the name in ASCII with a random end, at most 100
    characters. A name with no ASCII letter or digit gives the fallback with a random end.
    """
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    prefix = re.sub(r"[^a-z0-9]+", "-", ascii_name)[:93].strip("-") or fallback
    return f"{prefix}-{secrets.token_hex(3)}"


def make_shelter(session: Session, name: str, email: str, password: str) -> None:
    """A new shelter that waits for review, and its first member (B-62).

    It raises AccountError when the email has an account. Then roll back, so that no shelter stays.
    """
    shelter = Shelter(
        slug=new_slug(name), name=name, location=None, review_status="waiting_for_review"
    )
    session.add(shelter)
    session.flush()
    make_account(session, email, password, shelter.slug)
