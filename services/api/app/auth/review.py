"""The review of a new shelter by the moderator with a command, also without the review queue.

See the commands "waiting" and "approve" in app/auth/__main__.py and docs/authz.md. The approve
command makes the same decision and AuditEvent as the review queue (B-26).
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.accounts import AccountError
from app.auth.passwords import normal_email
from app.db.models import Member, Moderator, Shelter
from app.moderation import decisions


def waiting(session: Session) -> list[tuple[str, str, str]]:
    """(slug, name, email of a member) of each shelter that waits for review, oldest first."""
    query = (
        select(Shelter.slug, Shelter.name, Member.email)
        .join(Member, Member.shelter_id == Shelter.id)
        .where(Shelter.review_status == "waiting_for_review")
        .order_by(Shelter.created_at, Shelter.slug, Member.email)
    )
    return [(row.slug, row.name, row.email) for row in session.execute(query)]


def approve(session: Session, slug: str, moderator_email: str) -> None:
    """The moderator of the email approves a shelter that waits for review. Then it can publish."""
    email = normal_email(moderator_email)
    moderator = session.scalar(select(Moderator.id).where(Moderator.email == email))
    if moderator is None:
        raise AccountError(f"No moderator has the email {email}.")
    try:
        decisions.decide_shelter(session, moderator, slug, "approve")
    except LookupError:
        raise AccountError(f"No shelter has the id {slug}.") from None
    except decisions.NotInQueue:
        raise AccountError(f"The shelter {slug} does not wait for review.") from None
