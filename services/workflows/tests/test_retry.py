"""Criterion 1: a job that fails retries up to a set limit and then stops with a clear status."""

import uuid

from sqlalchemy import Engine

from tests.jobs import FAST_DEMO, row, run_all, worker
from workflows.demo import DEMO
from workflows.queue import enqueue


def test_a_job_that_always_fails_stops_as_failed_after_the_last_try(
    engine: Engine, shelter: uuid.UUID
) -> None:
    job_id = enqueue(engine, FAST_DEMO, shelter, "always-fails", {"fail_attempts": 99})

    assert run_all(worker(engine)) == FAST_DEMO.max_attempts == 3

    job = row(engine, job_id)
    assert (job.state, job.attempts, job.error) == ("failed", 3, "DemoFailure")
    assert job.finished_at is not None
    assert job.locked_until is None
    assert "done" not in job.data


def test_a_job_that_fails_one_time_succeeds_on_the_second_try(
    engine: Engine, shelter: uuid.UUID
) -> None:
    job_id = enqueue(engine, FAST_DEMO, shelter, "fails-once", {"fail_attempts": 1})

    assert run_all(worker(engine)) == 2

    job = row(engine, job_id)
    assert (job.state, job.attempts, job.node) == ("succeeded", 2, None)
    assert job.data == {"fail_attempts": 1, "prepared": True, "words": 0, "done": True}
    assert job.finished_at is not None


def test_a_failed_try_waits_for_the_retry_delay(engine: Engine, shelter: uuid.UUID) -> None:
    job_id = enqueue(engine, DEMO, shelter, "slow-retry", {"fail_attempts": 1})
    slow = worker(engine, workflow=DEMO)

    assert slow.run_once()
    assert not slow.run_once()

    job = row(engine, job_id)
    assert (job.state, job.attempts, job.error) == ("queued", 1, "DemoFailure")
