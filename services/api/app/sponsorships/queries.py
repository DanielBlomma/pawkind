"""The database queries of the simulated sponsorship endpoint."""

import uuid
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.db.models import Campaign, SponsorPreference


def published_campaigns(session: Session, slugs: list[str]) -> list[Campaign] | None:
    """The published campaigns in the sequence of the slugs, or None when one is unknown."""
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    if any("\x00" in slug for slug in slugs):
        return None
    query = select(Campaign).where(Campaign.slug.in_(slugs), Campaign.status == "published")
    found = {campaign.slug: campaign for campaign in session.scalars(query)}
    if len(found) != len(slugs):
        return None
    return [found[slug] for slug in slugs]


def record(
    session: Session, campaign_ids: list[uuid.UUID], amount: Decimal, key: uuid.UUID
) -> SponsorPreference:
    """The record of the key. A new key adds a record; a known key gives the existing record.

    ON CONFLICT makes a second request with the same key wait for the first one. Then it adds
    nothing, and the select reads the committed record of the first request.
    """
    added: SponsorPreference | None = session.scalar(
        insert(SponsorPreference)
        .values(id=uuid.uuid4(), campaign_ids=campaign_ids, amount=amount, idempotency_key=key)
        .on_conflict_do_nothing(index_elements=["idempotency_key"])
        .returning(SponsorPreference)
    )
    if added is not None:
        return added
    existing = session.scalar(
        select(SponsorPreference).where(SponsorPreference.idempotency_key == key)
    )
    assert existing is not None
    return existing
