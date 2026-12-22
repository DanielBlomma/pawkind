"""The report of a campaign by a user (B-26). It needs no login."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import rate_limit
from app.campaigns.schemas import ErrorOut
from app.db.models import Campaign, CampaignReport
from app.db.session import get_session
from app.moderation.schemas import ReportIn

router = APIRouter(prefix="/campaigns", tags=["reports"])


def locked_published(session: Session, slug: str) -> Campaign | None:
    """The published campaign, locked until the report commits.

    A decision of the moderator locks the same row (app/moderation/decisions.py). Thus a report
    waits for a rejection and then gives 404, and no report stays open outside the queue.
    """
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    if "\x00" in slug:
        return None
    query = select(Campaign).where(Campaign.slug == slug, Campaign.status == "published")
    return session.scalar(query.with_for_update())


@router.post(
    "/{campaign_id}/reports",
    status_code=204,
    responses={
        404: {"model": ErrorOut, "description": "No published campaign has this id."},
        429: {"model": ErrorOut, "description": "Too many reports. See Retry-After."},
    },
)
def report(
    campaign_id: str,
    body: ReportIn,
    request: Request,
    session: Annotated[Session, Depends(get_session)],
) -> None:
    """Report a published campaign to the moderator. The report goes to the review queue.

    The report only adds a record. It never changes the campaign, and its text never starts or
    authorizes an action (#2135).
    """
    rate_limit.check(session, request, "report")
    campaign = locked_published(session, campaign_id)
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
