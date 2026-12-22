import uuid
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app import rate_limit
from app.campaigns.schemas import ErrorOut
from app.db.session import get_session
from app.donations import queries
from app.donations.schemas import DonationIn, Receipt
from app.events.record import record_event
from app.events.visit import visit_of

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
        409: {"model": ErrorOut, "description": "The key has another campaign, amount or method."},
        429: {"model": ErrorOut, "description": "Too many donations. See Retry-After."},
    },
)
def donate(
    body: DonationIn,
    key: IdempotencyKey,
    session: SessionDep,
    request: Request,
    background: BackgroundTasks,
) -> Receipt:
    """Record one simulated donation. No money moves.

    A second request with the same Idempotency-Key adds no record and gives the same receipt.
    A new donation with the header X-Visit-Session also adds an anonymous visit event after the
    answer (docs/event-log.md). The event never stops or slows the donation.
    """
    rate_limit.check(session, request, "donation")
    campaign = queries.published_campaign(session, body.campaign_id)
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    donation, added = queries.record(session, campaign, body.amount, key, body.method)
    same = (donation.campaign_id, donation.amount, donation.method)
    if same != (campaign.id, body.amount, body.method):
        raise HTTPException(status_code=409, detail="Idempotency-Key used for another donation")
    session.commit()
    visit = visit_of(request)
    if added and visit is not None:
        background.add_task(record_event, visit.event("donation", campaign.slug, body.amount))
    return Receipt(
        reference=donation.id,
        campaign_id=campaign.slug,
        amount=float(donation.amount),
        method=body.method,
        created_at=donation.created_at,
        simulated=True,
    )
