import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app import rate_limit
from app.campaigns.schemas import ErrorOut
from app.db.session import get_session
from app.donations import queries
from app.donations.schemas import DonationIn, Receipt

router = APIRouter(prefix="/donations", tags=["donations"])
SessionDep = Annotated[Session, Depends(get_session)]
IdempotencyKey = Annotated[
    uuid.UUID,
    Header(
        alias="Idempotency-Key",
        description="A new uuid for each donation. Send the same uuid again to repeat a request.",
    ),
]


@router.post(
    "",
    status_code=201,
    responses={
        404: {"model": ErrorOut, "description": "No published campaign has this id."},
        409: {"model": ErrorOut, "description": "The key has another campaign or amount."},
        429: {"model": ErrorOut, "description": "Too many donations. See Retry-After."},
    },
)
def donate(body: DonationIn, key: IdempotencyKey, request: Request, session: SessionDep) -> Receipt:
    """Record one simulated donation. No money moves.

    A second request with the same Idempotency-Key adds no record and gives the same receipt.
    """
    rate_limit.check(session, request, "donation")
    campaign = queries.published_campaign(session, body.campaign_id)
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    donation = queries.record(session, campaign, body.amount, key)
    if donation.campaign_id != campaign.id or donation.amount != body.amount:
        raise HTTPException(status_code=409, detail="Idempotency-Key used for another donation")
    session.commit()
    return Receipt(
        reference=donation.id,
        campaign_id=campaign.slug,
        amount=float(donation.amount),
        created_at=donation.created_at,
        simulated=True,
    )
