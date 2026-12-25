"""The database work of the shelter pages (B-75). Each query is scoped by the shelter.

The shelter photo is the newest MediaAsset of the shelter with no animal, no campaign and no team
member. A person photo is the newest MediaAsset of the person. A new photo deletes the older ones.
"""

import uuid

from sqlalchemy import Row, Select, func, select
from sqlalchemy.orm import Session

from app.campaigns.queries import CardRow, cards
from app.db.models import Campaign, MediaAsset, Shelter, TeamMember

APPROVED = "approved"


def as_uuid(value: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(value)
    except ValueError:
        return None


def approved(session: Session, slug: str) -> Shelter | None:
    """The shelter only when the moderator approved it. Else None, also for an unknown slug."""
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    if "\x00" in slug:
        return None
    query = select(Shelter).where(Shelter.slug == slug, Shelter.review_status == APPROVED)
    return session.scalar(query)


def by_slug(session: Session, slug: str, lock: bool = False) -> Shelter:
    """The shelter of a member. The scope already proved that it exists."""
    query = select(Shelter).where(Shelter.slug == slug)
    return session.scalars(query.with_for_update() if lock else query).one()


def summaries(session: Session) -> list[Row[Shelter, int]]:
    """Each approved shelter with its number of published campaigns, in the sequence of the name."""
    published = func.count(Campaign.id).filter(Campaign.status == "published")
    query = (
        select(Shelter, published)
        .outerjoin(Campaign, Campaign.shelter_id == Shelter.id)
        .where(Shelter.review_status == APPROVED)
        .group_by(Shelter.id)
        .order_by(Shelter.name, Shelter.slug)
    )
    return list(session.execute(query))


def campaign_cards(session: Session, shelter: Shelter) -> list[CardRow]:
    query = cards().where(Campaign.status == "published", Campaign.shelter_id == shelter.id)
    return list(session.execute(query))


def team(session: Session, shelter: Shelter, consent_only: bool) -> list[TeamMember]:
    query = select(TeamMember).where(TeamMember.shelter_id == shelter.id)
    if consent_only:
        query = query.where(TeamMember.consent.is_(True))
    return list(session.scalars(query.order_by(TeamMember.created_at, TeamMember.id)))


def person_of(
    session: Session, shelter: Shelter, person_id: str, lock: bool = False
) -> TeamMember | None:
    found = as_uuid(person_id)
    if found is None:
        return None
    query = select(TeamMember).where(TeamMember.id == found, TeamMember.shelter_id == shelter.id)
    return session.scalar(query.with_for_update() if lock else query)


def _page_assets(shelter: Shelter) -> Select[MediaAsset]:
    return select(MediaAsset).where(
        MediaAsset.shelter_id == shelter.id,
        MediaAsset.animal_id.is_(None),
        MediaAsset.campaign_id.is_(None),
    )


def photos(session: Session, shelter: Shelter) -> dict[uuid.UUID | None, MediaAsset]:
    """The newest photo of the shelter (key None) and of each person (key the person id)."""
    query = _page_assets(shelter).order_by(MediaAsset.created_at, MediaAsset.id)
    return {asset.team_member_id: asset for asset in session.scalars(query)}


def photos_of(session: Session, shelter: Shelter, person: TeamMember | None) -> list[MediaAsset]:
    """Each photo of the shelter (person None) or of the person."""
    column = MediaAsset.team_member_id
    owner = column.is_(None) if person is None else column == person.id
    query = _page_assets(shelter).where(owner).order_by(MediaAsset.created_at, MediaAsset.id)
    return list(session.scalars(query))


def newest(photos: list[MediaAsset]) -> MediaAsset | None:
    """The newest photo of a list in the creation sequence."""
    return photos[-1] if photos else None


def page_photo(
    session: Session, shelter: Shelter, photo_id: str, consent_only: bool
) -> MediaAsset | None:
    """A stored photo of the page. With consent_only, a person photo only when the person agrees.

    A demo photo has no stored file (its uri is a file of the web), so it is not here.
    """
    found = as_uuid(photo_id)
    if found is None:
        return None
    query = (
        _page_assets(shelter)
        .outerjoin(TeamMember, MediaAsset.team_member_id == TeamMember.id)
        .where(MediaAsset.id == found, MediaAsset.is_demo.is_(False))
    )
    if consent_only:
        query = query.where(MediaAsset.team_member_id.is_(None) | TeamMember.consent.is_(True))
    return session.scalar(query)


def add_photo(
    session: Session, shelter: Shelter, person: TeamMember | None, content_type: str, ext: str
) -> MediaAsset:
    photo_id = uuid.uuid4()
    photo = MediaAsset(
        id=photo_id,
        shelter_id=shelter.id,
        team_member_id=None if person is None else person.id,
        uri=f"shelters/{shelter.id}/page/{photo_id}.{ext}",
        content_type=content_type,
    )
    session.add(photo)
    session.flush()
    return photo
