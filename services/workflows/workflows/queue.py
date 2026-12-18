"""Add a job to the queue, once for each idempotency key of a shelter."""

import uuid

from app.db.models import WorkflowRun
from sqlalchemy import Engine, func, select
from sqlalchemy.dialects.postgresql import insert

from workflows.model import Data, Workflow

RUNS = WorkflowRun.metadata.tables["workflow_runs"]


def enqueue(
    engine: Engine, workflow: Workflow, shelter_id: uuid.UUID, key: str, data: Data
) -> uuid.UUID:
    """Give the id of the new job, or of the job that already has this key."""
    new = (
        insert(RUNS)
        .values(
            shelter_id=shelter_id,
            kind=workflow.kind,
            state="queued",
            idempotency_key=key,
            node=workflow.nodes[0].name,
            data=data,
            max_attempts=workflow.max_attempts,
            deadline_at=func.now() + workflow.deadline,
        )
        .on_conflict_do_nothing(index_elements=["shelter_id", "idempotency_key"])
        .returning(RUNS.c.id)
    )
    with engine.begin() as connection:
        job_id = connection.scalar(new)
        if job_id is None:
            same_key = (RUNS.c.shelter_id == shelter_id) & (RUNS.c.idempotency_key == key)
            job_id = connection.scalar(select(RUNS.c.id).where(same_key))
    assert isinstance(job_id, uuid.UUID)
    return job_id
