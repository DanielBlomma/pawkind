"""The automatic translation of a campaign (B-66, #3242): start the job and read its state.

The send to the moderator starts one job in services/workflows. The worker saves the checked
translation in the name, story and purpose of the campaign, in the same transaction as the end of
the job. When the model fails or the check refuses, the campaign keeps only the original text, and
the job records the failure. The moderator sees the state in the queue before the approval.
"""

import time
from collections.abc import Callable
from datetime import datetime
from typing import Any, Literal

from sqlalchemy import ColumnElement, String, cast, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.campaigns.schemas import Strict
from app.db.models import Campaign, CampaignRevision, WorkflowRun
from app.shelter_campaigns import translation_contract as contract

# On Cloud Run the worker has CPU only while a request runs (B-81). Thus the send and the queue
# wait a maximum of this time while the translation is in progress.
WAIT_SECONDS = 3.0
STEP_SECONDS = 0.25
PENDING = ("queued", "running")


class TranslationOut(Strict):
    """pending: the job runs. ready: the campaign has the translation. failed: only the original.

    error is a short code of the failure, for example "rejected" (the fact check refused the reply),
    "timeout", "failed", "unavailable" (no model) or "deadline". Never a message or a text.
    """

    state: Literal["pending", "ready", "failed"]
    error: str | None = None


def job_of_campaign() -> ColumnElement[bool]:
    """The join condition of a campaign and its translation job, for one statement."""
    key = func.concat(f"{contract.KIND}:", cast(Campaign.id, String))
    return (WorkflowRun.shelter_id == Campaign.shelter_id) & (WorkflowRun.idempotency_key == key)


def start(session: Session, campaign: Campaign, revision: CampaignRevision) -> None:
    """Add the job in the transaction of the send. The job gets only the sent text."""
    data = {
        "campaign_id": str(campaign.id),
        "locale": revision.content["locale"],
        "parts": revision.content["parts"],
    }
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


def state_of(job: WorkflowRun | None, now: datetime) -> TranslationOut | None:
    """The state of the job, or None when the campaign has no job. A job that did not end before
    its deadline failed, also when no worker runs.
    """
    if job is None:
        return None
    if job.state in PENDING:
        if now < job.deadline_at:
            return TranslationOut(state="pending")
        return TranslationOut(state="failed", error="deadline")
    record: dict[str, Any] = job.data.get("translation") or {}
    if job.state == "succeeded" and record.get("error", "failed") is None:
        return TranslationOut(state="ready")
    return TranslationOut(state="failed", error=record.get("error") or job.error or "failed")


def of(session: Session, campaign: Campaign) -> TranslationOut | None:
    query = select(WorkflowRun, func.now()).where(
        WorkflowRun.shelter_id == campaign.shelter_id,
        WorkflowRun.idempotency_key == contract.idempotency_key(campaign.id),
    )
    row = session.execute(query).one_or_none()
    return None if row is None else state_of(row[0], row[1])


def is_pending(state: TranslationOut | None) -> bool:
    return state is not None and state.state == "pending"


def wait_while(session: Session, pending: Callable[[], bool]) -> None:
    """Wait a maximum of WAIT_SECONDS while pending() is true. Each read is a new transaction, so
    that it sees the commits of the worker.
    """
    end = time.monotonic() + WAIT_SECONDS
    while pending() and time.monotonic() < end:
        time.sleep(STEP_SECONDS)
        session.commit()


def wait_for(session: Session, campaign: Campaign) -> None:
    """Wait while the translation of the campaign is in progress (see wait_while)."""
    wait_while(session, lambda: is_pending(of(session, campaign)))
