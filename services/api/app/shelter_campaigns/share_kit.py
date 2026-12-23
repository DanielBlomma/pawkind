"""The Share kit of a published campaign (B-139): 6 post texts that the shelter copies and posts.

The worker in services/workflows makes the texts and keeps them in the data of the job. Only a
member of the shelter gets them, and everyone gets them for the demo shelter (#2595). The demo
campaigns of the browser tab are not in the API, so they have no Share kit (#2366).
"""

import time
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from sqlalchemy.orm import Session

from app import rate_limit
from app.auth.scope import CurrentMe, ShelterScope
from app.campaigns.schemas import Locale, Strict
from app.db.models import Campaign, WorkflowRun
from app.shelter_campaigns import drafts, share_kit_job
from app.shelter_campaigns.routes import LIMITED, READ, WRITE, SessionDep, found

router = APIRouter(prefix="/shelters/{shelter_id}/campaigns", tags=["shelter campaigns"])
RESPONSES = {
    **READ,
    **LIMITED,
    404: WRITE[404],
    409: {"model": WRITE[409]["model"], "description": "The campaign is not published."},
    503: {"model": WRITE[409]["model"], "description": "WEB_URL is not set."},
}


class ShareText(Strict):
    network: Literal["facebook", "instagram", "tiktok"]
    locale: Locale
    text: str
    link: str


class ShareKitOut(Strict):
    """in_progress: wait. ready: texts has the 6 texts. failed: show an error and try again."""

    state: Literal["in_progress", "ready", "failed"]
    texts: list[ShareText] | None = None


def published(session: Session, shelter: str, campaign_id: str) -> Campaign:
    campaign = found(session, shelter, campaign_id)
    if campaign.status != "published":
        raise HTTPException(status_code=409, detail="Only a published campaign has a Share kit")
    return campaign


def state_of(job: WorkflowRun, failed: bool) -> ShareKitOut:
    if failed:
        return ShareKitOut(state="failed")
    if job.state != "succeeded":
        return ShareKitOut(state="in_progress")
    fields = ShareText.model_fields
    texts = [
        ShareText.model_validate({name: text[name] for name in fields})
        for text in job.data["share_kit"]["texts"]
    ]
    return ShareKitOut(state="ready", texts=texts)


def waited(session: Session, campaign: Campaign) -> ShareKitOut:
    """The answer, after a wait while the job is in progress: the same wait as a draft (B-81)."""
    end = time.monotonic() + drafts.WAIT_SECONDS
    result = state_of(*share_kit_job.job_of(session, campaign))
    while result.state == "in_progress" and time.monotonic() < end:
        time.sleep(drafts.STEP_SECONDS)
        # A new transaction: the next read sees the commits of the worker and a new now().
        session.commit()
        result = state_of(*share_kit_job.job_of(session, campaign))
    return result


@router.get("/{campaign_id}/share-kit", responses=RESPONSES)
def get_share_kit(
    shelter: ShelterScope,
    me: CurrentMe,
    campaign_id: str,
    session: SessionDep,
    request: Request,
    retry: bool = False,
) -> ShareKitOut:
    """The Share kit of a published campaign. The first call starts its job, once.

    retry=true is the "try again" of the web: a failed job runs again, in the same row. A call
    without it never changes a failed job. It is a GET, because the demo shelter is open only to
    read (#2595), and the judges also try again.
    """
    limit = "share_kit_retry" if retry else "share_kit"
    rate_limit.check(session, request, limit, member=me.email if me else None)
    campaign = published(session, shelter, campaign_id)
    share_kit_job.start(session, campaign, again=retry)
    return waited(session, campaign)
