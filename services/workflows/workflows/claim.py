"""Take the next job that is ready, in one transaction with a row lock."""

import uuid
from datetime import timedelta
from typing import Any

from sqlalchemy import Connection, Row, func, select, update

from workflows.model import Job
from workflows.queue import RUNS

# A running job with an old lease lost its worker. Another worker can take it.
FREE = RUNS.c.locked_until.is_(None) | (RUNS.c.locked_until < func.now())
EXPIRED = (RUNS.c.deadline_at <= func.now()).label("expired")


def next_job(connection: Connection, kinds: list[str]) -> Row[Any] | None:
    ready = (
        RUNS.c.kind.in_(kinds)
        & RUNS.c.state.in_(["queued", "running"])
        & (RUNS.c.run_after <= func.now())
        & FREE
    )
    query = (
        select(RUNS, EXPIRED)
        .where(ready)
        .order_by(RUNS.c.run_after, RUNS.c.created_at)
        .limit(1)
        .with_for_update(of=RUNS, skip_locked=True)
    )
    return connection.execute(query).one_or_none()


def start(connection: Connection, row: Row[Any], lease: timedelta) -> Job | None:
    """Give the job to this worker, or stop it when it has no time or no try left."""
    if row.expired:
        stop(connection, row.id, "timed_out", "deadline")
        return None
    if row.attempts >= row.max_attempts:
        # The last try ended without a result: its worker stopped.
        stop(connection, row.id, "failed", "worker_stopped")
        return None
    attempt = row.attempts + 1
    values = {"state": "running", "attempts": attempt, "locked_until": func.now() + lease}
    connection.execute(update(RUNS).where(RUNS.c.id == row.id).values(values))
    return Job(row.id, row.shelter_id, row.kind, attempt, row.node, row.data)


def stop(connection: Connection, job_id: uuid.UUID, state: str, error: str) -> None:
    values = {"state": state, "error": error, "finished_at": func.now(), "locked_until": None}
    connection.execute(update(RUNS).where(RUNS.c.id == job_id).values(values))
