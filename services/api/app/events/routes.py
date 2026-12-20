import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, BackgroundTasks, Header, Request, Response
from pydantic import Field

from app.campaigns.schemas import Strict
from app.events.record import record_event
from app.events.visit import SESSION_HEADER, visit_of

router = APIRouter(prefix="/events", tags=["events"])


class EventIn(Strict):
    """A push on a campaign card or Donate (click), or on Share, Copy link or a share link."""

    kind: Literal["click", "share"]
    campaign_id: str = Field(max_length=100)  # The slug of the campaign.


@router.post("", status_code=204, response_class=Response)
async def record(
    body: EventIn,
    request: Request,
    background: BackgroundTasks,
    session: Annotated[uuid.UUID, Header(alias=SESSION_HEADER, description="The random tab id.")],
) -> None:
    """Record one anonymous event after the answer. See docs/event-log.md."""
    visit = visit_of(request)
    if visit is not None:
        background.add_task(record_event, visit.event(body.kind, body.campaign_id))
