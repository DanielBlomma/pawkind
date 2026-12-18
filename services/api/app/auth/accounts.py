"""Make the account of a shelter member or of the moderator."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.passwords import hash_password
from app.db.models import Member, Moderator, Shelter


class AccountError(Exception):
    """The account cannot be made. The message is for the person who runs the command."""


def make_account(session: Session, email: str, password: str, shelter_slug: str | None) -> None:
    """A member of the shelter with this slug, or the moderator when the slug is None.

    The email must be in lower case, and no member or moderator can have it.
    """
    taken = session.scalar(select(Member.id).where(Member.email == email)) or session.scalar(
        select(Moderator.id).where(Moderator.email == email)
    )
    if taken:
        raise AccountError(f"An account with the email {email} exists.")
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
