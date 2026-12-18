"""The report of a campaign by a user (B-26). It needs no login."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.campaigns.schemas import ErrorOut
from app.db.models import CampaignReport
from app.db.session import get_session
from app.donations.queries import published_campaign
from app.moderation.schemas import ReportIn

router = APIRouter(prefix="/campaigns", tags=["reports"])


@router.post(
    "/{campaign_id}/reports",
    status_code=204,
    responses={404: {"model": ErrorOut, "description": "No published campaign has this id."}},
)
def report(
    campaign_id: str, body: ReportIn, session: Annotated[Session, Depends(get_session)]
) -> None:
    """Report a published campaign to the moderator. The report goes to the review queue.

    The report only adds a record. It never changes the campaign, and its text never starts or
    authorizes an action (#2135).
    """
    campaign = published_campaign(session, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    session.add(
        CampaignReport(
            shelter_id=campaign.shelter_id,
            campaign_id=campaign.id,
            reason=body.reason,
            note=body.note or None,
        )
    )
    session.commit()
