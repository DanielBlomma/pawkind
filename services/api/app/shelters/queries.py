"""The database queries of the shelter endpoints. Each query is scoped by the shelter."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Campaign, DonationSimulation, Shelter


def owned_campaign(session: Session, shelter_slug: str, campaign_slug: str) -> Campaign | None:
    """The campaign only when the shelter owns it. Each status shows, because it is the owner."""
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    if "\x00" in shelter_slug + campaign_slug:
        return None
    query = (
        select(Campaign)
        .join(Shelter, Campaign.shelter_id == Shelter.id)
        .where(Shelter.slug == shelter_slug, Campaign.slug == campaign_slug)
    )
    return session.scalar(query)


def donations(session: Session, campaign: Campaign) -> list[DonationSimulation]:
    """The donations of the campaign, newest first. The seed donations are the oldest."""
    query = (
        select(DonationSimulation)
        .where(DonationSimulation.campaign_id == campaign.id)
        .order_by(DonationSimulation.created_at.desc(), DonationSimulation.id.desc())
    )
    return list(session.scalars(query))


def review_status(session: Session, shelter_slug: str) -> str | None:
    return session.scalar(select(Shelter.review_status).where(Shelter.slug == shelter_slug))
