import uuid
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app import rate_limit
from app.auth import sessions
from app.auth.schemas import Me
from app.campaigns.schemas import ErrorOut
from app.db.session import get_session
from app.donations import queries
from app.donations.claim import claim_hash
from app.donations.schemas import DonationIn, Receipt
from app.donors.scope import donor_of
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


def me_of_request(session: Session, request: Request) -> Me | None:
    """The account of the session cookie, or None. The cookie is not a parameter of the OpenAPI
    schema, because the donation needs no login (#2215).
    """
    token = request.cookies.get(sessions.COOKIE)
    return sessions.me_of(session, token) if token else None


@router.post(
    "",
    status_code=201,
    responses={
        404: {"model": ErrorOut, "description": "No published campaign has this id."},
        409: {
            "model": ErrorOut,
            "description": "The key has another campaign, amount, method, claim token or donor.",
        },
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
    The donation of a logged-in donor goes into the account at once (B-119). A donation without
    login can have a claim_token: then the browser can put the receipt into an account later.
    """
    rate_limit.check(session, request, "donation")
    campaign = queries.published_campaign(session, body.campaign_id)
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    claim, donor = claim_hash(body.claim_token), donor_of(session, me_of_request(session, request))
    links = {"donor_id": donor, "claim_token_hash": claim}
    donation, added = queries.record(session, campaign, body.amount, key, body.method, links)
    same = (donation.campaign_id, donation.amount, donation.method, donation.claim_token_hash)
    if same + (donation.donor_id,) != (campaign.id, body.amount, body.method, claim, donor):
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
