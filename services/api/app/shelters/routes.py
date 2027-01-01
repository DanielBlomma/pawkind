from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.auth.scope import ShelterScope
from app.campaigns.schemas import ErrorOut
from app.db.models import Shelter
from app.db.session import get_session
from app.shelter_campaigns.routes import WRITE, Writer
from app.shelters import queries
from app.shelters.schemas import CampaignDonations, DonationOut, PlaceIn

router = APIRouter(prefix="/shelters", tags=["shelters"])
SessionDep = Annotated[Session, Depends(get_session)]


@router.get(
    "/{shelter_id}/campaigns/{campaign_id}/donations",
    responses={
        401: {"model": ErrorOut, "description": "Login required (not for the demo shelter)."},
        403: {"model": ErrorOut, "description": "The login is not of this shelter."},
        404: {"model": ErrorOut, "description": "The shelter has no such campaign."},
    },
)
def campaign_donations(
    shelter: ShelterScope, campaign_id: str, session: SessionDep
) -> CampaignDonations:
    """The recorded donations of one campaign of the shelter, newest first, and the raised amount.

    Only a member of the shelter can read it, and everyone can read the demo shelter (B-19).
    An unknown campaign and a campaign of another shelter give the same 404.
    """
    campaign = queries.owned_campaign(session, shelter, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    # One read of the rows: the raised amount is their sum, so it always agrees with the list.
    # It is the same sum as Campaign.raised_amount of the public campaign data.
    rows = queries.donations(session, campaign)
    raised = sum((row.amount for row in rows), Decimal(0))
    listed = [
        DonationOut(created_at=row.created_at, amount=float(row.amount), demo=row.is_demo)
        for row in rows
    ]
    return CampaignDonations(campaign_id=campaign.slug, raised=float(raised), donations=listed)


@router.post(
    "/{shelter_id}/publish",
    status_code=204,
    responses={
        401: {"model": ErrorOut, "description": "Login required."},
        403: {"model": ErrorOut, "description": "Not of this shelter, or not approved."},
    },
)
def publish(shelter: ShelterScope, session: SessionDep) -> None:
    """Examine the review status of the shelter, for a member of it. 204 when it is approved.

    A shelter that waits for review gets 403 (B-62), and a rejected shelter too (B-26). This
    endpoint changes no data and publishes no campaign, and the web app does not use it (SR-08).
    The own dashboard uses POST /shelters/{shelter_id}/campaigns/{campaign_id}/publish: the API
    keeps that campaign and sends it to the review of the moderator.
    """
    status = queries.review_status(session, shelter)
    if status == "rejected":
        raise HTTPException(status_code=403, detail="Shelter rejected")
    if status != "approved":
        raise HTTPException(status_code=403, detail="Waiting for review")


@router.put("/{shelter_id}/place", responses={401: WRITE[401], 403: WRITE[403]})
def set_place(shelter: ShelterScope, member: Writer, body: PlaceIn, session: SessionDep) -> PlaceIn:
    """Set or change the place of the shelter (B-66). A campaign goes to the moderator only when
    its shelter has a place. Only a member of an approved shelter sets it.
    """
    session.execute(update(Shelter).where(Shelter.slug == shelter).values(location=body.place))
    session.commit()
    return body
