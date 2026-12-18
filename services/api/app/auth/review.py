"""The review of a new shelter by the moderator, until the review screen exists (B-26).

See the commands "waiting" and "approve" in app/auth/__main__.py and docs/authz.md.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.accounts import AccountError
from app.db.models import Member, Shelter


def waiting(session: Session) -> list[tuple[str, str, str]]:
    """(slug, name, email of a member) of each shelter that waits for review, oldest first."""
    query = (
        select(Shelter.slug, Shelter.name, Member.email)
        .join(Member, Member.shelter_id == Shelter.id)
        .where(Shelter.review_status == "waiting_for_review")
        .order_by(Shelter.created_at, Shelter.slug, Member.email)
    )
    return [(row.slug, row.name, row.email) for row in session.execute(query)]


def approve(session: Session, slug: str) -> None:
    """The shelter can publish after this. An approved shelter stays approved."""
    shelter = session.scalar(select(Shelter).where(Shelter.slug == slug))
    if shelter is None:
        raise AccountError(f"No shelter has the id {slug}.")
    shelter.review_status = "approved"
