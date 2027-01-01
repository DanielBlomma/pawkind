"""The database queries of the public campaign endpoints. Only published campaigns show."""

from typing import Any

from sqlalchemy import Row, ScalarSelect, Select, case, func, or_, select
from sqlalchemy.orm import Session

from app.adoption import needs_extra_help
from app.campaigns.schemas import Cause, Location, Species
from app.db.models import (
    Animal,
    Campaign,
    CampaignRevision,
    MediaAsset,
    ProgressUpdate,
    Shelter,
)
from app.shelter_campaigns.translation_contract import OTHER

CardRow = Row[Campaign, Animal, Shelter, str, str]


def first_image() -> ScalarSelect[str]:
    """The first image of the Animal or the Campaign of the query. A seed image gives its uri. A
    photo of a campaign (B-23) gives the path of its public endpoint, GET /campaigns/{id}/photos/.
    """
    public = func.concat("/campaigns/", Campaign.slug, "/photos/", MediaAsset.id)
    return (
        select(case((MediaAsset.campaign_id.is_(None), MediaAsset.uri), else_=public))
        .where(or_(MediaAsset.animal_id == Animal.id, MediaAsset.campaign_id == Campaign.id))
        .order_by(MediaAsset.created_at, MediaAsset.id)
        .limit(1)
        .scalar_subquery()
    )


def stated_age() -> ScalarSelect[str]:
    """The age text that the shelter gave for the Campaign of the query, for the adoption-wait
    model (B-237). NULL when the campaign has no revision, as a seed campaign. The facts do not
    change after the create, so the first revision has them.
    """
    return (
        select(CampaignRevision.content[("facts", "age")].astext)
        .where(CampaignRevision.campaign_id == Campaign.id)
        .order_by(CampaignRevision.number)
        .limit(1)
        .scalar_subquery()
    )


def cards() -> Select[Campaign, Animal, Shelter, str, str]:
    """The campaigns of each status with the animal, the shelter, the first image of the animal
    and the age text of the shelter.

    The sequence is the creation sequence. It never uses a photo score (ModelResult) or the
    adoption-wait model.
    """
    return (
        select(Campaign, Animal, Shelter, first_image(), stated_age())
        .join(Animal, Campaign.animal_id == Animal.id)
        .join(Shelter, Campaign.shelter_id == Shelter.id)
        .order_by(Campaign.created_at, Campaign.id)
    )


def _published() -> Select[Campaign, Animal, Shelter, str, str]:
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


def public_text(text: dict[str, str] | None) -> dict[str, str] | None:
    """The text of a campaign in en and ms, or None when it has no text. An editor campaign has
    the text in the language of the shelter, and the page shows the original text in the other
    language until it has a translation (#3242).
    """
    return both(text) if text else None


def is_translated(campaign: Campaign) -> bool:
    """True when an editor campaign has the automatic translation in the other language (B-66)."""
    other = OTHER.get(campaign.locale or "")
    return other is not None and other in (campaign.story or {})


def source(text: dict[str, str]) -> str | None:
    """The language of an update that a shelter wrote in one language, else None."""
    return next(iter(text)) if len(text) == 1 else None


def card_fields(row: CardRow) -> dict[str, Any]:
    """The fields of a browse card, in the shape of CampaignCard."""
    campaign, animal, shelter, image, age = row
    return {
        "id": campaign.slug,
        "name": public_text(campaign.name),
        "purpose": public_text(campaign.purpose),
        "cause": campaign.cause,
        "target": campaign.target_amount,
        "raised": campaign.raised_amount,
        "verified": campaign.verification is not None,
        "needs_extra_help": needs_extra_help(animal.species, campaign.story, image, age),
        "published_at": campaign.published_at,
        "animal": {
            "id": str(animal.id),
            "name": animal.name,
            "species": animal.species,
            "image": image,
        },
        "shelter": {"id": shelter.slug, "name": shelter.name, "location": shelter.location},
        "original_locale": campaign.locale,
        "translated": is_translated(campaign),
    }


# The source text of an editor campaign without a verification source (B-66). It is no verified
# need: "verified" stays false.
APPROVED = {
    "en": "The PawKind moderator approved this campaign.",
    "ms": "Moderator PawKind telah meluluskan kempen ini.",
}


# The verification source of an editor campaign that the moderator approved with a stored evidence
# file (B-156). The app does not know if the moderator opened the file, so the text does not say it.
EVIDENCE_APPROVED = {
    "en": "The shelter gave an evidence file, and the PawKind moderator approved the campaign.",
    "ms": "Pusat perlindungan memberi fail bukti, dan moderator PawKind meluluskan kempen ini.",
}


def approval_note(campaign: Campaign) -> dict[str, str] | None:
    """The approval note for an editor campaign (it has a locale), else None."""
    return APPROVED if campaign.locale is not None else None


def detail_fields(session: Session, row: CardRow) -> dict[str, Any]:
    """The fields of a campaign page, in the shape of CampaignDetail."""
    campaign = row[0]
    updates = [
        {"date": u.published_on, "text": both(u.text), "locale": source(u.text)}
        for u in updates_of(session, campaign)
    ]
    return {
        **card_fields(row),
        "verification": campaign.verification or approval_note(campaign),
        "story": public_text(campaign.story),
        "updates": updates,
    }
