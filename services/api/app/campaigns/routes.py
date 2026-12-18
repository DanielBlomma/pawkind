from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.campaigns import queries
from app.campaigns.schemas import (
    CampaignCard,
    CampaignDetail,
    Cause,
    ErrorOut,
    Locale,
    Location,
    Species,
)
from app.campaigns.search import matches
from app.db.session import get_session

router = APIRouter(prefix="/campaigns", tags=["campaigns"])
SessionDep = Annotated[Session, Depends(get_session)]


@router.get("")
def list_campaigns(
    session: SessionDep,
    q: Annotated[str, Query(description="Search text. Case and accents do not matter.")] = "",
    locale: Annotated[Locale, Query(description="The language of the search.")] = "en",
    species: Species | None = None,
    location: Location | None = None,
    cause: Cause | None = None,
) -> list[CampaignCard]:
    """The published campaigns in the creation sequence, with the search and the filters.

    The search looks in the campaign name, the purpose, the animal name and the shelter name.
    """
    cards = []
    for row in queries.published_cards(session, species, location, cause):
        campaign, animal, shelter, _ = row
        texts = [campaign.name[locale], (campaign.purpose or {})[locale], animal.name, shelter.name]
        if matches(q, texts):
            cards.append(CampaignCard.model_validate(queries.card_fields(row)))
    return cards


@router.get("/{campaign_id}", responses={404: {"model": ErrorOut}})
def get_campaign(campaign_id: str, session: SessionDep) -> CampaignDetail:
    """One published campaign. An unknown id, a draft or a campaign in review gives 404."""
    row = queries.published_card(session, campaign_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    campaign = row[0]
    updates = [{"date": u.published_on, "text": u.text} for u in queries.updates(session, campaign)]
    return CampaignDetail.model_validate(
        {
            **queries.card_fields(row),
            "verification": campaign.verification,
            "story": campaign.story,
            "updates": updates,
        }
    )
