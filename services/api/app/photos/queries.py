"""The database work of the photo endpoints. Each query is scoped by the shelter or the status."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Campaign, MediaAsset


def as_uuid(photo_id: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(photo_id)
    except ValueError:
        return None


# The maximum number of stored photos of one campaign (SR-12), so that the bucket cannot grow
# without a stop. A delete makes space for a new upload again.
MAX_CAMPAIGN_PHOTOS = 10


def photo_count(session: Session, campaign: Campaign) -> int:
    query = (
        select(func.count()).select_from(MediaAsset).where(MediaAsset.campaign_id == campaign.id)
    )
    return session.scalar(query) or 0


def campaign_photos(session: Session, campaign: Campaign) -> list[MediaAsset]:
    query = (
        select(MediaAsset)
        .where(MediaAsset.campaign_id == campaign.id)
        .order_by(MediaAsset.created_at, MediaAsset.id)
    )
    return list(session.scalars(query))


def photo_of(session: Session, campaign: Campaign, photo_id: str) -> MediaAsset | None:
    found = as_uuid(photo_id)
    if found is None:
        return None
    query = select(MediaAsset).where(MediaAsset.id == found, MediaAsset.campaign_id == campaign.id)
    return session.scalar(query)


def public_photo(session: Session, campaign_slug: str, photo_id: str) -> MediaAsset | None:
    """The photo only when its campaign is published. Else None, also for an unknown id."""
    found = as_uuid(photo_id)
    if found is None or "\x00" in campaign_slug:
        return None
    query = (
        select(MediaAsset)
        .join(Campaign, MediaAsset.campaign_id == Campaign.id)
        .where(
            MediaAsset.id == found,
            Campaign.slug == campaign_slug,
            Campaign.status == "published",
        )
    )
    return session.scalar(query)


def add_photo(session: Session, campaign: Campaign, content_type: str, ext: str) -> MediaAsset:
    photo_id = uuid.uuid4()
    key = f"shelters/{campaign.shelter_id}/campaigns/{campaign.id}/{photo_id}.{ext}"
    photo = MediaAsset(
        id=photo_id,
        shelter_id=campaign.shelter_id,
        campaign_id=campaign.id,
        uri=key,
        content_type=content_type,
    )
    session.add(photo)
    session.flush()
    return photo
