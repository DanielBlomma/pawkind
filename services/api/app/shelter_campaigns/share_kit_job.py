"""The Share kit job of a published campaign (B-139) in workflow_runs: its input, its start and
the start again after a failure.

The job gets only the approved facts and the campaign links, never the body of a request. There
is one job for each campaign (share_kit_contract.idempotency_key), also after a try again.
"""

import os
from datetime import datetime
from typing import Any
from urllib.parse import quote

from fastapi import HTTPException
from sqlalchemy import ColumnElement, func, or_, select, type_coerce, update
from sqlalchemy.dialects.postgresql import JSONB, insert
from sqlalchemy.orm import Session

from app.db.models import Animal, Campaign, WorkflowRun
from app.shelter_campaigns import queries
from app.shelter_campaigns import share_kit_contract as contract
from app.shelter_campaigns.schemas import ShareFacts

# A job that will not give texts: it ended without a result, or its deadline passed before it
# ended. The API gives "failed" for it, and only "try again" runs it again.
ENDED = ("failed", "timed_out")
IN_PROGRESS = ("queued", "running")


def failed(moment: Any) -> ColumnElement[bool]:
    """moment: a fresh time of the database (clock_timestamp), not the start of the transaction,
    because the request can wait for the lock of the campaign."""
    late = WorkflowRun.state.in_(IN_PROGRESS) & (WorkflowRun.deadline_at <= moment)
    return or_(WorkflowRun.state.in_(ENDED), late)


def links(slug: str) -> dict[str, str]:
    """The campaign page in each language. The web URL comes from the environment, never from a
    request, so that nobody puts another host into the job of a demo campaign."""
    web = os.environ.get("WEB_URL", "").rstrip("/")
    if not web:
        raise HTTPException(status_code=503, detail="Share kit not available")
    return {locale: f"{web}/{locale}/campaigns/{quote(slug, safe='')}" for locale in ("en", "ms")}


def facts_of(session: Session, campaign: Campaign) -> tuple[str, ShareFacts]:
    """The language of the shelter and the approved facts.

    A campaign of the editor has them in its newest revision. A seed campaign has no revision:
    its text is in en, and its facts are the animal, the purpose and the target of the campaign.
    """
    revision = queries.newest(session, campaign)
    if revision is not None:
        stored = revision.content["facts"]
        given = {name: stored[name] for name in ShareFacts.model_fields}
        return revision.content["locale"], ShareFacts.model_validate(given)
    animal = session.get_one(Animal, campaign.animal_id)
    seed = {
        "animal_name": animal.name,
        "species": animal.species,
        "care_need": (campaign.purpose or {}).get("en"),
        "target": campaign.target_amount,
    }
    return "en", ShareFacts.model_validate(seed)


def job_data(session: Session, campaign: Campaign) -> dict[str, Any]:
    locale, facts = facts_of(session, campaign)
    return {"locale": locale, "facts": facts.model_dump(mode="json"), "links": links(campaign.slug)}


def same_job(campaign: Campaign) -> ColumnElement[bool]:
    key = contract.idempotency_key(campaign.id)
    return (WorkflowRun.shelter_id == campaign.shelter_id) & (WorkflowRun.idempotency_key == key)


def start(session: Session, campaign: Campaign, again: bool) -> None:
    """Add the job once. again: a failed job goes back to the queue, in the same row. A job that
    did not fail and has old links (a new WEB_URL) also goes back to the queue, with new links.

    A job that goes back keeps attempts, because it is the ownership token of the worker: a worker
    that had the job before cannot change it any more. It gets MAX_ATTEMPTS new tries.
    """
    data = job_data(session, campaign)
    # One time after the lock of the campaign, for the check of the deadline and the new deadline.
    moment: datetime = session.execute(select(func.clock_timestamp())).scalar_one()
    new = insert(WorkflowRun).values(
        shelter_id=campaign.shelter_id,
        kind=contract.KIND,
        state="queued",
        idempotency_key=contract.idempotency_key(campaign.id),
        node=contract.NODE,
        data=data,
        max_attempts=contract.MAX_ATTEMPTS,
        run_after=moment,
        deadline_at=moment + contract.DEADLINE,
    )
    session.execute(new.on_conflict_do_nothing(index_elements=["shelter_id", "idempotency_key"]))
    # Each job that did not fail: a job that ends during the wait must not give the old links.
    old_links = ~failed(moment) & (WorkflowRun.data["links"] != type_coerce(data["links"], JSONB))
    queued = {
        "state": "queued",
        "node": contract.NODE,
        "data": data,
        "max_attempts": WorkflowRun.attempts + contract.MAX_ATTEMPTS,
        "run_after": moment,
        "deadline_at": moment + contract.DEADLINE,
        "locked_until": None,
        "finished_at": None,
        "error": None,
    }
    rerun = or_(failed(moment), old_links) if again else old_links
    session.execute(update(WorkflowRun).where(same_job(campaign), rerun).values(queued))
    session.commit()


def job_of(session: Session, campaign: Campaign) -> tuple[WorkflowRun, bool, str]:
    """The job, True when it failed, and the status of the campaign, from one snapshot."""
    status = select(Campaign.status).where(Campaign.id == campaign.id).scalar_subquery()
    query = select(WorkflowRun, failed(func.clock_timestamp()), status).where(same_job(campaign))
    row = session.execute(query).one()
    return row[0], bool(row[1]), str(row[2])
