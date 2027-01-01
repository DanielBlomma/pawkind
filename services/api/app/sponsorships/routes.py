import uuid
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, Request

from app import rate_limit
from app.campaigns.schemas import ErrorOut
from app.donations.routes import SessionDep
from app.sponsorships import queries
from app.sponsorships.schemas import Sponsorship, SponsorshipIn

router = APIRouter(prefix="/sponsorships", tags=["sponsorships"])
SponsorshipKey = Annotated[
    uuid.UUID,
    Header(
        alias="Idempotency-Key",
        description=(
            "Use a new UUID for each sponsorship. Use the same UUID to repeat the same request."
        ),
    ),
]


@router.post(
    "",
    status_code=201,
    responses={
        404: {"model": ErrorOut, "description": "A campaign id is not a published campaign."},
        409: {"model": ErrorOut, "description": "The key has other campaigns or another amount."},
        429: {"model": ErrorOut, "description": "Too many sponsorships. See Retry-After."},
    },
)
def sponsor(
    body: SponsorshipIn, key: SponsorshipKey, session: SessionDep, request: Request
) -> Sponsorship:
    """Record the total amount and the campaign IDs of one simulated sponsorship.

    The API does not split the amount. No money moves, and the raised amounts do not change.

    A second request with the same Idempotency-Key adds no record and gives the same answer.
    The rate limit "sponsorship" (B-33) counts each request of one client.
    """
    rate_limit.check(session, request, "sponsorship")
    campaigns = queries.published_campaigns(session, body.campaign_ids)
    if campaigns is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    ids = [campaign.id for campaign in campaigns]
    sponsorship = queries.record(session, ids, body.amount, key)
    if sponsorship.campaign_ids != ids or sponsorship.amount != body.amount:
        raise HTTPException(status_code=409, detail="Idempotency-Key used for another sponsorship")
    session.commit()
    return Sponsorship(
        reference=sponsorship.id,
        campaign_ids=body.campaign_ids,
        amount=float(sponsorship.amount),
        created_at=sponsorship.created_at,
        simulated=True,
    )
