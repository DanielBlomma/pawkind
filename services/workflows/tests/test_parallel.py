"""Criterion 3: jobs with the same idempotency key, and workers, at the same time do the work
one time."""

import threading
import uuid
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

from sqlalchemy import Engine, func, select

from tests.jobs import FAST_DEMO, row, spied, worker
from workflows import claim
from workflows.queue import RUNS, enqueue


def at_the_same_time[T](count: int, action: Callable[[], T]) -> list[T]:
    barrier = threading.Barrier(count)

    def go() -> T:
        barrier.wait()
        return action()

    with ThreadPoolExecutor(count) as pool:
        return list(pool.map(lambda _: go(), range(count)))


def test_ten_enqueues_with_the_same_key_at_the_same_time_give_one_job(
    engine: Engine, shelter: uuid.UUID
) -> None:
    ids = at_the_same_time(10, lambda: enqueue(engine, FAST_DEMO, shelter, "same", {}))

    assert len(set(ids)) == 1
    with engine.connect() as connection:
        assert connection.scalar(select(func.count()).select_from(RUNS)) == 1


def test_a_second_worker_skips_a_job_while_a_worker_takes_it(
    engine: Engine, shelter: uuid.UUID
) -> None:
    calls: list[str] = []
    workflow = spied(calls)
    job_id = enqueue(engine, workflow, shelter, "one-job", {})

    with engine.begin() as connection:
        found = claim.next_job(connection, [workflow.kind])
        assert found is not None
        # The first worker has not ended its claim. The second worker gets no job.
        assert not worker(engine, workflow).run_once()
        job = claim.start(connection, found, timedelta(minutes=1))
    assert job is not None
    worker(engine, workflow).run_job(job, workflow)

    assert calls == ["prepare", "work"]
    done = row(engine, job_id)
    assert (done.state, done.attempts) == ("succeeded", 1)
