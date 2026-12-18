"""The SQL of the worker. Each change of a running job is guarded by its ownership token."""

from datetime import timedelta

from sqlalchemy import ColumnElement, Connection, case, func, update

from workflows.model import Job
from workflows.queue import RUNS

EXPIRED = (RUNS.c.deadline_at <= func.now()).label("expired")


def owned(job: Job) -> ColumnElement[bool]:
    """True while this worker still has the lease of the job."""
    return (
        (RUNS.c.id == job.id)
        & (RUNS.c.shelter_id == job.shelter_id)
        & (RUNS.c.state == "running")
        & (RUNS.c.attempts == job.attempt)
        & (RUNS.c.locked_until > func.now())
    )


def checkpoint(connection: Connection, job: Job, node: str | None, lease: timedelta) -> bool | None:
    """Keep the next node and the data, and extend the lease.

    None: the worker lost the job. True: the run passed its deadline.
    """
    values = {"node": node, "data": job.data, "locked_until": func.now() + lease}
    query = update(RUNS).where(owned(job)).values(values).returning(EXPIRED)
    return connection.scalar(query)


def end(connection: Connection, job: Job, state: str, error: str | None = None) -> None:
    values = {"state": state, "error": error, "finished_at": func.now(), "locked_until": None}
    connection.execute(update(RUNS).where(owned(job)).values(values))


def fail(connection: Connection, job: Job, error: str, delay: timedelta) -> None:
    """Try again after the delay, or stop with failed after the last try."""
    last = RUNS.c.attempts >= RUNS.c.max_attempts
    values = {
        "state": case((last, "failed"), else_="queued"),
        "finished_at": case((last, func.now()), else_=None),
        "run_after": func.now() + delay,
        "locked_until": None,
        "error": error,
    }
    connection.execute(update(RUNS).where(owned(job)).values(values))
