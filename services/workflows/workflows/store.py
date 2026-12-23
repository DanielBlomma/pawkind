"""The SQL of the worker. Each change of a running job is guarded by its ownership token."""

from datetime import timedelta
from typing import Any

from sqlalchemy import ColumnElement, Connection, case, func, literal, or_, type_coerce, update
from sqlalchemy.dialects.postgresql import JSONB

from workflows.model import Job
from workflows.queue import RUNS


def owned(job: Job) -> ColumnElement[bool]:
    """True while this worker still has the lease of the job."""
    return (
        (RUNS.c.id == job.id)
        & (RUNS.c.shelter_id == job.shelter_id)
        & (RUNS.c.state == "running")
        & (RUNS.c.attempts == job.attempt)
        # The time of the check, not the start of the transaction: a save of the node can wait
        # for a row lock before the checkpoint (B-66).
        & (RUNS.c.locked_until > func.clock_timestamp())
    )


def add(entry: dict[str, Any]) -> ColumnElement[Any]:
    """The history with one more entry at the end."""
    return RUNS.c.history.op("||")(type_coerce([entry], JSONB))


def checkpoint(
    connection: Connection, job: Job, node: str | None, lease: timedelta, entry: dict[str, Any]
) -> str | None:
    """Keep the data and the next node in one statement. Give the new state: "running" when the
    job continues here, "succeeded" after the last node, "timed_out" after the deadline, or None
    when another worker has the job now.
    """
    late = RUNS.c.deadline_at <= func.clock_timestamp()
    ended = or_(late, literal(node is None))
    values = {
        "node": node,
        "data": job.data,
        "history": add(entry),
        "state": case((late, "timed_out"), else_="running" if node is not None else "succeeded"),
        "error": case((late, "deadline"), else_=None),
        "finished_at": case((ended, func.now()), else_=None),
        "locked_until": case((ended, None), else_=func.now() + lease),
    }
    query = update(RUNS).where(owned(job)).values(values).returning(RUNS.c.state)
    state = connection.scalar(query)
    return None if state is None else str(state)


def fail(
    connection: Connection, job: Job, entry: dict[str, Any], delay: timedelta, stop: bool
) -> None:
    """Try again after the delay. Stop with timed_out after the deadline, or with failed
    after the last try or when stop is True."""
    late = RUNS.c.deadline_at <= func.now()
    last = (RUNS.c.attempts >= RUNS.c.max_attempts) | literal(stop)
    values = {
        "state": case((late, "timed_out"), (last, "failed"), else_="queued"),
        "finished_at": case((late | last, func.now()), else_=None),
        "run_after": func.now() + delay,
        "locked_until": None,
        "error": case((late, "deadline"), else_=entry["error"]),
        "history": add(entry),
    }
    connection.execute(update(RUNS).where(owned(job)).values(values))
