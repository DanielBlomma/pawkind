"""The database queries of the public campaign endpoints. Only published campaigns show."""

from typing import Any

from sqlalchemy import Row, ScalarSelect, Select, select
from sqlalchemy.orm import Session

from app.adoption import needs_extra_help
from app.campaigns.schemas import Cause, Location, Species
from app.db.models import Animal, Campaign, MediaAsset, ProgressUpdate, Shelter

CardRow = Row[Campaign, Animal, Shelter, str]


def first_image() -> ScalarSelect[str]:
    """The uri of the first image of the Animal of the query."""
    return (
        select(MediaAsset.uri)
        .where(MediaAsset.animal_id == Animal.id)
        .order_by(MediaAsset.created_at, MediaAsset.id)
        .limit(1)
        .scalar_subquery()
    )


def cards() -> Select[Campaign, Animal, Shelter, str]:
    """The campaigns of each status with the animal, the shelter and the first image of the animal.

    The sequence is the creation sequence. It never uses a photo score (ModelResult) or the
    adoption-wait model.
    """
    return (
        select(Campaign, Animal, Shelter, first_image())
        .join(Animal, Campaign.animal_id == Animal.id)
        .join(Shelter, Campaign.shelter_id == Shelter.id)
        .order_by(Campaign.created_at, Campaign.id)
    )


def _published() -> Select[Campaign, Animal, Shelter, str]:
    return cards().where(Campaign.status == "published")


def published_cards(
    session: Session, species: Species | None, location: Location | None, cause: Cause | None
) -> list[CardRow]:
    query = _published()
    if species:
        query = query.where(Animal.species == species)
    if location:
        query = query.where(Shelter.location == location)
    if cause:
        query = query.where(Campaign.cause == cause)
    return list(session.execute(query))


def published_card(session: Session, slug: str) -> CardRow | None:
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    # Without this check, the query fails and the API gives 500.
    if "\x00" in slug:
        return None
    return session.execute(_published().where(Campaign.slug == slug)).first()


def updates_of(session: Session, campaign: Campaign) -> list[ProgressUpdate]:
    """The progress updates of the campaign, newest first."""
    query = (
        select(ProgressUpdate)
        .where(ProgressUpdate.campaign_id == campaign.id)
        .order_by(ProgressUpdate.published_on.desc(), ProgressUpdate.created_at.desc())
    )
    return list(session.scalars(query))


def both(text: dict[str, str]) -> dict[str, str]:
    """The text in en and ms. A shelter writes an update in one language (B-32), and the page
    shows it as the shelter wrote it in the other language too.
    """
    return {"en": text.get("en") or text.get("ms", ""), "ms": text.get("ms") or text.get("en", "")}


def source(text: dict[str, str]) -> str | None:
    """The language of an update that a shelter wrote in one language, else None."""
    return next(iter(text)) if len(text) == 1 else None


def card_fields(row: CardRow) -> dict[str, Any]:
    """The fields of a browse card, in the shape of CampaignCard."""
    campaign, animal, shelter, image = row
    return {
        "id": campaign.slug,
        "name": campaign.name,
        "purpose": campaign.purpose,
        "cause": campaign.cause,
        "target": campaign.target_amount,
        "raised": campaign.raised_amount,
        "verified": campaign.verification is not None,
        "needs_extra_help": needs_extra_help(animal.species, campaign.story, image),
        "published_at": campaign.published_at,
        "animal": {
            "id": str(animal.id),
            "name": animal.name,
            "species": animal.species,
            "image": image,
        },
        "shelter": {"id": shelter.slug, "name": shelter.name, "location": shelter.location},
    }


def detail_fields(session: Session, row: CardRow) -> dict[str, Any]:
    """The fields of a campaign page, in the shape of CampaignDetail."""
    campaign = row[0]
    updates = [
        {"date": u.published_on, "text": both(u.text), "locale": source(u.text)}
        for u in updates_of(session, campaign)
    ]
    return {
        **card_fields(row),
        "verification": campaign.verification,
        "story": campaign.story,
        "updates": updates,
    }
