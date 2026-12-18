"""The SQL of the worker. Each change of a running job is guarded by its ownership token."""

from datetime import timedelta

from sqlalchemy import ColumnElement, Connection, case, func, literal, or_, update

from workflows.model import Job
from workflows.queue import RUNS


def owned(job: Job) -> ColumnElement[bool]:
    """True while this worker still has the lease of the job."""
    return (
        (RUNS.c.id == job.id)
        & (RUNS.c.shelter_id == job.shelter_id)
        & (RUNS.c.state == "running")
        & (RUNS.c.attempts == job.attempt)
        & (RUNS.c.locked_until > func.now())
    )


def checkpoint(connection: Connection, job: Job, node: str | None, lease: timedelta) -> bool:
    """Keep the data and the next node in one statement. True when the job continues here.

    After the deadline the job ends as timed_out. After the last node it ends as succeeded.
    False also when another worker has the job now.
    """
    late = RUNS.c.deadline_at <= func.now()
    ended = or_(late, literal(node is None))
    values = {
        "node": node,
        "data": job.data,
        "state": case((late, "timed_out"), else_="running" if node is not None else "succeeded"),
        "error": case((late, "deadline"), else_=None),
        "finished_at": case((ended, func.now()), else_=None),
        "locked_until": case((ended, None), else_=func.now() + lease),
    }
    query = update(RUNS).where(owned(job)).values(values).returning(RUNS.c.state)
    return bool(connection.scalar(query) == "running")


def fail(connection: Connection, job: Job, error: str, delay: timedelta) -> None:
    """Try again after the delay. Stop with timed_out after the deadline, or with failed
    after the last try."""
    late = RUNS.c.deadline_at <= func.now()
    last = RUNS.c.attempts >= RUNS.c.max_attempts
    values = {
        "state": case((late, "timed_out"), (last, "failed"), else_="queued"),
        "finished_at": case((late | last, func.now()), else_=None),
        "run_after": func.now() + delay,
        "locked_until": None,
        "error": case((late, "deadline"), else_=error),
    }
    connection.execute(update(RUNS).where(owned(job)).values(values))
