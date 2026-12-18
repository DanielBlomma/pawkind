"""Criterion 2: a worker that lost its lease cannot change the job of the new worker."""

import time
import uuid
from datetime import timedelta

from sqlalchemy import Engine

from tests.jobs import FAST_DEMO, row
from workflows import claim, store
from workflows.model import Job
from workflows.queue import enqueue

MINUTE = timedelta(minutes=1)


def take(engine: Engine, lease: timedelta) -> Job:
    with engine.begin() as connection:
        found = claim.next_job(connection, [FAST_DEMO.kind])
        assert found is not None
        job = claim.start(connection, found, lease)
    assert job is not None
    return job


def test_an_old_worker_cannot_replace_the_checkpoint_of_the_new_worker(
    engine: Engine, shelter: uuid.UUID
) -> None:
    job_id = enqueue(engine, FAST_DEMO, shelter, "two-workers", {})
    old_job = take(engine, timedelta(seconds=0.5))
    time.sleep(0.6)
    new_job = take(engine, timedelta(minutes=1))
    with engine.begin() as connection:
        assert store.checkpoint(connection, new_job, "finish", MINUTE, {"by": "new"})

    with engine.begin() as connection:
        assert not store.checkpoint(connection, old_job, None, MINUTE, {"by": "old"})
        store.fail(connection, old_job, {"error": "old"}, timedelta(0), True)

    job = row(engine, job_id)
    assert (job.state, job.attempts, job.node, job.error) == ("running", 2, "finish", None)
    assert job.history == [{"by": "new"}]
