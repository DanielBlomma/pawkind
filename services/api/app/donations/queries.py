"""The database queries of the simulated donation endpoint."""

import uuid
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.db.models import Campaign, DonationSimulation


def published_campaign(session: Session, slug: str) -> Campaign | None:
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    if "\x00" in slug:
        return None
    query = select(Campaign).where(Campaign.slug == slug, Campaign.status == "published")
    return session.scalar(query)


def record(
    session: Session,
    campaign: Campaign,
    amount: Decimal,
    key: uuid.UUID,
    method: str = "card",
    links: dict[str, uuid.UUID | None] | None = None,
) -> tuple[DonationSimulation, bool]:
    """The record of the key, and True when it is new. A new key adds a record; a known key
    gives the existing record. links: donor_id and claim_token_hash of a new record (B-119).

    ON CONFLICT makes a second request with the same key wait for the first one. Then it adds
    nothing, and the select reads the committed record of the first request.
    """
    added: DonationSimulation | None = session.scalar(
        insert(DonationSimulation)
        .values(
            id=uuid.uuid4(),
            shelter_id=campaign.shelter_id,
            campaign_id=campaign.id,
            amount=amount,
            method=method,
            idempotency_key=key,
            **(links or {}),
        )
        .on_conflict_do_nothing(index_elements=["idempotency_key"])
        .returning(DonationSimulation)
    )
    if added is not None:
        return added, True
    existing = session.scalar(
        select(DonationSimulation).where(DonationSimulation.idempotency_key == key)
    )
    assert existing is not None
    return existing, False
