from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.campaigns.schemas import ErrorOut
from app.db.session import get_session
from app.shelters import queries
from app.shelters.schemas import CampaignDonations, DonationOut

router = APIRouter(prefix="/shelters", tags=["shelters"])
SessionDep = Annotated[Session, Depends(get_session)]


@router.get(
    "/{shelter_id}/campaigns/{campaign_id}/donations",
    responses={404: {"model": ErrorOut, "description": "The shelter has no such campaign."}},
)
def campaign_donations(shelter_id: str, campaign_id: str, session: SessionDep) -> CampaignDonations:
    """The recorded donations of one campaign of the shelter, newest first, and the raised amount.

    An unknown shelter, an unknown campaign and a campaign of another shelter give the same 404.
    """
    campaign = queries.owned_campaign(session, shelter_id, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    listed = [
        DonationOut(created_at=d.created_at, amount=float(d.amount), demo=d.is_demo)
        for d in queries.donations(session, campaign)
    ]
    return CampaignDonations(
        campaign_id=campaign.slug, raised=float(campaign.raised_amount), donations=listed
    )
