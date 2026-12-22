"""The database queries of the /donor endpoints. Each query reads only the data of one donor."""

import uuid
from typing import Any

from sqlalchemy import Select, or_, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.campaigns.queries import both, card_fields, cards, source, updates_of
from app.db.models import Campaign, DonationSimulation, DonorFollow
from app.donations.claim import claim_hash


def claim(session: Session, donor: uuid.UUID, reference: uuid.UUID, token: uuid.UUID) -> str:
    """Put the donation into the account in one atomic update: "claimed", "unknown" (no donation
    with this reference and token) or "taken" (another donor has it).
    """
    hashed = claim_hash(token)
    receipt = (DonationSimulation.id == reference, DonationSimulation.claim_token_hash == hashed)
    free = or_(DonationSimulation.donor_id.is_(None), DonationSimulation.donor_id == donor)
    query = update(DonationSimulation).where(*receipt, free).values(donor_id=donor)
    if session.execute(query.returning(DonationSimulation.id)).first() is not None:
        session.commit()
        return "claimed"
    found = session.scalar(select(DonationSimulation.id).where(*receipt))
    return "taken" if found is not None else "unknown"


def follow(session: Session, donor: uuid.UUID, campaign: Campaign) -> None:
    values = {"id": uuid.uuid4(), "donor_id": donor, "campaign_id": campaign.id}
    session.execute(insert(DonorFollow).values(values).on_conflict_do_nothing())
    session.commit()


def unfollow(session: Session, donor: uuid.UUID, slug: str) -> None:
    session.query(DonorFollow).filter(
        DonorFollow.donor_id == donor,
        DonorFollow.campaign_id.in_(select(Campaign.id).where(Campaign.slug == slug)),
    ).delete(synchronize_session=False)
    session.commit()


def donations(session: Session, donor: uuid.UUID) -> list[dict[str, Any]]:
    """The donations of the donor, newest first."""
    query = (
        select(DonationSimulation, Campaign.slug, Campaign.name)
        .join(Campaign, DonationSimulation.campaign_id == Campaign.id)
        .where(DonationSimulation.donor_id == donor)
        .order_by(DonationSimulation.created_at.desc(), DonationSimulation.id.desc())
    )
    return [
        {
            "reference": row.DonationSimulation.id,
            "campaign_id": row.slug,
            "campaign_name": both(row.name),
            "amount": row.DonationSimulation.amount,
            "created_at": row.DonationSimulation.created_at,
        }
        for row in session.execute(query)
    ]


def followed_ids(donor: uuid.UUID) -> Select[uuid.UUID]:
    return select(DonorFollow.campaign_id).where(DonorFollow.donor_id == donor)


def campaigns(session: Session, donor: uuid.UUID) -> list[dict[str, Any]]:
    """The published campaigns with a donation or a follow of the donor, each with its newest
    progress update.
    """
    donated = select(DonationSimulation.campaign_id).where(DonationSimulation.donor_id == donor)
    followed = set(session.scalars(followed_ids(donor)))
    mine = or_(Campaign.id.in_(donated), Campaign.id.in_(followed_ids(donor)))
    rows = session.execute(cards().where(Campaign.status == "published", mine))
    return [campaign_fields(session, row, row[0].id in followed) for row in rows]


def campaign_fields(session: Session, row: Any, followed: bool) -> dict[str, Any]:
    newest = next(iter(updates_of(session, row[0])), None)
    update_fields = newest and {
        "date": newest.published_on,
        "text": both(newest.text),
        "locale": source(newest.text),
    }
    return {**card_fields(row), "followed": followed, "newest_update": update_fields}
