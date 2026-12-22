"""The AI draft of a campaign of a shelter (B-28): start the workflow and read its state.

The worker in services/workflows runs the job. The job gets only the facts of the newest
revision, never the body of the request. The workflow cannot save or publish text: the editor
shows the draft, and the shelter approves it with the preview and "Approve and publish".
"""

import time
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app import rate_limit
from app.auth.scope import CurrentMe, ShelterScope
from app.campaigns.schemas import Strict
from app.db.models import Campaign, WorkflowRun
from app.shelter_campaigns import draft_contract as contract
from app.shelter_campaigns import queries
from app.shelter_campaigns.routes import LIMITED, READ, WRITE, SessionDep, Writer, found
from app.shelter_campaigns.schemas import Parts

router = APIRouter(prefix="/shelters/{shelter_id}/campaigns", tags=["shelter campaigns"])
NO_DRAFT = "No draft"
# On Cloud Run the container has CPU only while it handles a request, and the worker runs in the
# same container (B-81). Thus a draft request waits while the job is in progress, so that the
# worker can do the job. The wait stays below the 5 s fetch timeout of the web.
WAIT_SECONDS = 3.0
STEP_SECONDS = 0.25


class DraftOut(Strict):
    """in_progress: wait. ai_ready: parts is the AI draft. template: the editor keeps revision 1."""

    state: Literal["in_progress", "ai_ready", "template"]
    parts: Parts | None = None


def state_of(job: WorkflowRun, now: Any) -> DraftOut:
    """A job that did not end before its deadline gives the template, also when no worker runs."""
    if job.state in ("queued", "running"):
        return DraftOut(state="in_progress" if now < job.deadline_at else "template")
    draft = job.data.get("draft") if job.state == "succeeded" else None
    if draft and draft.get("source") == "model":
        return DraftOut(state="ai_ready", parts=Parts.model_validate(draft["parts"]))
    return DraftOut(state="template")


def job_of(session: Session, campaign: Campaign) -> WorkflowRun | None:
    key = contract.idempotency_key(campaign.id)
    query = select(WorkflowRun).where(
        WorkflowRun.shelter_id == campaign.shelter_id, WorkflowRun.idempotency_key == key
    )
    return session.scalar(query)


def answer(session: Session, campaign: Campaign) -> DraftOut:
    job = job_of(session, campaign)
    if job is None:
        raise HTTPException(status_code=404, detail=NO_DRAFT)
    return state_of(job, session.scalar(select(func.now())))


def waited(session: Session, campaign: Campaign) -> DraftOut:
    """The answer, after a wait of max WAIT_SECONDS while the job is in progress."""
    end = time.monotonic() + WAIT_SECONDS
    result = answer(session, campaign)
    while result.state == "in_progress" and time.monotonic() < end:
        time.sleep(STEP_SECONDS)
        # A new transaction: the next read sees the commits of the worker and a new now().
        session.commit()
        result = answer(session, campaign)
    return result


@router.post("/{campaign_id}/draft", responses={**WRITE, **LIMITED})
def start_draft(
    shelter: ShelterScope, member: Writer, campaign_id: str, session: SessionDep, request: Request
) -> DraftOut:
    """Start the AI draft of a draft campaign, once. A second call gives the same job."""
    rate_limit.check(session, request, "draft_start", member=member.email)
    campaign = found(session, shelter, campaign_id)
    last = queries.newest(session, campaign)
    if last is None or campaign.status != "draft":
        raise HTTPException(status_code=409, detail="Only a draft can get an AI draft")
    data = {"locale": last.content["locale"], "facts": last.content["facts"]}
    new = insert(WorkflowRun).values(
        shelter_id=campaign.shelter_id,
        kind=contract.KIND,
        state="queued",
        idempotency_key=contract.idempotency_key(campaign.id),
        node=contract.NODE,
        data=data,
        max_attempts=contract.MAX_ATTEMPTS,
        deadline_at=func.now() + contract.DEADLINE,
    )
    session.execute(new.on_conflict_do_nothing(index_elements=["shelter_id", "idempotency_key"]))
    session.commit()
    return waited(session, campaign)


@router.get("/{campaign_id}/draft", responses={**READ, 404: WRITE[404], **LIMITED})
def get_draft(
    shelter: ShelterScope, me: CurrentMe, campaign_id: str, session: SessionDep, request: Request
) -> DraftOut:
    """The state of the AI draft of a campaign of the shelter. The demo counts only per address."""
    rate_limit.check(session, request, "draft_read", member=me.email if me else None)
    return waited(session, found(session, shelter, campaign_id))
