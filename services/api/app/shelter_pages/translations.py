"""The automatic translation of the about text and of the team cards (B-148, #3242).

A save of a changed text starts one job in services/workflows, in the transaction of the save, and
keeps the id of the job on the row. The worker writes the translation only while the row still
has that job id, so the job of an older save never writes. When the model fails or the check
refuses, the text keeps no translation, and the job records the failure.
"""

import uuid

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.db.models import WorkflowRun
from app.shelter_campaigns.translations import is_pending, state_of, wait_while
from app.shelter_pages import translation_contract as contract


def start(
    session: Session,
    shelter_id: uuid.UUID,
    person_id: uuid.UUID | None,
    locale: str,
    parts: dict[str, str],
) -> uuid.UUID:
    """Add the job of one save and give its id. Each save gets a new job."""
    data = {
        "person_id": None if person_id is None else str(person_id),
        "locale": locale,
        "parts": parts,
    }
    new = insert(WorkflowRun).values(
        shelter_id=shelter_id,
        kind=contract.KIND,
        state="queued",
        idempotency_key=f"{contract.KIND}:{uuid.uuid4()}",
        node=contract.NODE,
        data=data,
        max_attempts=contract.MAX_ATTEMPTS,
        deadline_at=func.now() + contract.DEADLINE,
    )
    job: uuid.UUID = session.execute(new.returning(WorkflowRun.id)).scalar_one()
    return job


def card_parts(role: str, text: str) -> dict[str, str]:
    """The parts of a team card that go to the model: never the name, and no empty text."""
    return {"role": role, "text": text} if text else {"role": role}


def wait_for(session: Session, job: uuid.UUID | None) -> None:
    """On Cloud Run the worker has CPU only while a request runs (B-81). Thus the save waits a
    short time while its job is in progress, the same as the send of a campaign.
    """
    if job is None:
        return

    def pending() -> bool:
        query = select(WorkflowRun, func.now()).where(WorkflowRun.id == job)
        row = session.execute(query).one_or_none()
        return row is not None and is_pending(state_of(row[0], row[1]))

    wait_while(session, pending)
