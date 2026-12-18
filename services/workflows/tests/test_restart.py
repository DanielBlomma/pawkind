"""Criterion 2: a job continues after a restart of the worker."""

import time
import uuid
from datetime import timedelta

import pytest
from sqlalchemy import Engine

from tests.jobs import Crash, row, run_all, spied, worker
from workflows.queue import enqueue

LEASE = timedelta(seconds=0.5)
PREPARED = {"prepared": True, "words": 0}


def test_a_new_worker_continues_at_the_node_where_the_old_worker_stopped(
    engine: Engine, shelter: uuid.UUID
) -> None:
    calls: list[str] = []
    workflow = spied(calls, crashes=1)
    job_id = enqueue(engine, workflow, shelter, "restart", {})

    with pytest.raises(Crash):
        worker(engine, workflow, LEASE).run_once()
    stopped = row(engine, job_id)
    assert (stopped.state, stopped.node, stopped.data) == ("running", "work", PREPARED)

    new_worker = worker(engine, workflow, LEASE)
    assert not new_worker.run_once()  # The lease of the old worker is still valid.
    time.sleep(LEASE.total_seconds() + 0.1)
    assert run_all(new_worker) == 1

    job = row(engine, job_id)
    assert (job.state, job.attempts) == ("succeeded", 2)
    assert job.data == {**PREPARED, "done": True}
    assert calls == ["prepare", "work", "work"]  # "prepare" did not run again.


def test_a_job_that_stops_each_worker_also_stops_at_the_retry_limit(
    engine: Engine, shelter: uuid.UUID
) -> None:
    calls: list[str] = []
    workflow = spied(calls, crashes=99)
    job_id = enqueue(engine, workflow, shelter, "always-crashes", {})

    for _ in range(workflow.max_attempts):
        with pytest.raises(Crash):
            worker(engine, workflow, LEASE).run_once()
        time.sleep(LEASE.total_seconds() + 0.1)
    assert run_all(worker(engine, workflow, LEASE)) == 1

    job = row(engine, job_id)
    assert (job.state, job.attempts, job.error) == ("failed", 3, "worker_stopped")
    assert calls == ["prepare", "work", "work", "work"]
