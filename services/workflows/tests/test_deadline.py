"""A job that passes its deadline stops with the status timed_out."""

import time
import uuid
from dataclasses import replace
from datetime import timedelta

from sqlalchemy import Engine

from tests.jobs import FAST_DEMO, row, run_all, spied, worker
from workflows.model import Data, Job
from workflows.queue import enqueue


def test_a_job_after_its_deadline_runs_no_node(engine: Engine, shelter: uuid.UUID) -> None:
    calls: list[str] = []
    workflow = spied(calls, deadline=timedelta(0))
    job_id = enqueue(engine, workflow, shelter, "late", {})

    assert run_all(worker(engine, workflow)) == 1

    job = row(engine, job_id)
    assert (job.state, job.error, job.attempts) == ("timed_out", "deadline", 0)
    assert calls == []


def test_a_job_that_passes_its_deadline_between_nodes_stops(
    engine: Engine, shelter: uuid.UUID
) -> None:
    prepare, work = FAST_DEMO.nodes

    def slow(job: Job) -> Data:
        time.sleep(1.1)
        return prepare.step(job)

    nodes = (replace(prepare, step=slow), work)
    workflow = replace(FAST_DEMO, nodes=nodes, deadline=timedelta(seconds=1))
    job_id = enqueue(engine, workflow, shelter, "slow", {})

    assert run_all(worker(engine, workflow)) == 1

    job = row(engine, job_id)
    assert (job.state, job.error, job.node) == ("timed_out", "deadline", "work")
    assert "done" not in job.data
