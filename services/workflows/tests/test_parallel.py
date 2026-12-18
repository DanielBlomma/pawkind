"""Criterion 3: jobs with the same idempotency key at the same time do the work one time."""

import threading
import time
import uuid
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace

from sqlalchemy import Engine, func, select

from tests.jobs import FAST_DEMO, row, spied, worker
from workflows.model import Data, Job
from workflows.queue import RUNS, enqueue
from workflows.tools import Toolbox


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


def test_two_workers_at_the_same_time_do_the_work_one_time(
    engine: Engine, shelter: uuid.UUID
) -> None:
    calls: list[str] = []
    prepare, work = spied(calls).nodes

    def slow(job: Job, tools: Toolbox) -> Data:
        time.sleep(0.3)
        return prepare.step(job, tools)

    workflow = replace(FAST_DEMO, nodes=(replace(prepare, step=slow), work))
    job_id = enqueue(engine, workflow, shelter, "one-job", {})

    claims = at_the_same_time(2, worker(engine, workflow).run_once)

    assert sorted(claims) == [False, True]
    assert calls == ["prepare", "work"]
    job = row(engine, job_id)
    assert (job.state, job.attempts) == ("succeeded", 1)
