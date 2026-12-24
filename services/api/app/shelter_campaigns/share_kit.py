"""The Share kit of a published campaign (B-139): 6 post texts that the shelter copies and posts.

The worker in services/workflows makes the texts and keeps them in the data of the job. Only a
member of the shelter gets them, and everyone gets them for the seed campaigns of the demo
shelter (#2595). The demo campaigns of the browser tab are not in the API: no Share kit (#2366).
"""

import time
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from sqlalchemy.orm import Session

from app import rate_limit
from app.auth.schemas import Me
from app.auth.scope import CurrentMe, ShelterScope
from app.campaigns.schemas import Locale, Strict
from app.db.models import Campaign, WorkflowRun
from app.shelter_campaigns import drafts, queries, share_kit_job
from app.shelter_campaigns.routes import LIMITED, READ, WRITE, SessionDep, found

router = APIRouter(prefix="/shelters/{shelter_id}/campaigns", tags=["shelter campaigns"])
RESPONSES = {
    **READ,
    **LIMITED,
    404: WRITE[404],
    409: {"model": WRITE[409]["model"], "description": "The campaign is not published."},
    503: {"model": WRITE[409]["model"], "description": "WEB_URL is not set."},
}


class TextPart(Strict):
    """A part of a text in sequence. The care need is a fact as the shelter wrote it, so it keeps
    the language of the shelter (facts_locale), also in a text of the other language."""

    kind: Literal["text", "care_need", "link"]
    text: str


class ShareText(Strict):
    network: Literal["facebook", "instagram", "tiktok"]
    locale: Locale
    text: str
    parts: list[TextPart]
    link: str


class ShareKitOut(Strict):
    """in_progress: wait. ready: texts has the 6 texts. failed: show an error and try again.
    facts_locale: the language of the approved facts (only when ready)."""

    state: Literal["in_progress", "ready", "failed"]
    texts: list[ShareText] | None = None
    facts_locale: Locale | None = None


NOT_PUBLISHED = "Only a published campaign has a Share kit"


def published(session: Session, shelter: str, campaign_id: str, me: Me | None) -> Campaign:
    """The campaign, locked until the commit, so that its status does not change before the job.

    The demo shelter is open only for its seed campaigns (no revision). A campaign that a member
    made needs a login of the shelter, also on the demo shelter.
    """
    campaign = found(session, shelter, campaign_id, lock=True)
    member = me is not None and me.shelter_id == shelter
    if not member and queries.newest(session, campaign) is not None:
        if me is None:
            raise HTTPException(status_code=401, detail="Login required")
        raise HTTPException(status_code=403, detail="No access to this shelter")
    if campaign.status != "published":
        raise HTTPException(status_code=409, detail=NOT_PUBLISHED)
    return campaign


def state_of(job: WorkflowRun, failed: bool, status: str) -> ShareKitOut:
    if status != "published":  # The moderator changed the status during the wait.
        raise HTTPException(status_code=409, detail=NOT_PUBLISHED)
    if failed:
        return ShareKitOut(state="failed")
    if job.state != "succeeded":
        return ShareKitOut(state="in_progress")
    fields = ShareText.model_fields
    texts = [
        ShareText.model_validate({name: text[name] for name in fields})
        for text in job.data["share_kit"]["texts"]
    ]
    return ShareKitOut(state="ready", texts=texts, facts_locale=job.data["locale"])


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
    campaign = published(session, shelter, campaign_id, me)
    share_kit_job.start(session, campaign, again=retry)
    return waited(session, campaign)
