"""A job that passes its deadline stops with the status timed_out."""

import time
import uuid
from dataclasses import replace
from datetime import timedelta

from sqlalchemy import Engine

from tests.jobs import FAST_DEMO, row, run_all, spied, worker
from workflows.model import Data, Job, Node
from workflows.queue import enqueue
from workflows.tools import Toolbox


def test_a_job_after_its_deadline_runs_no_node(engine: Engine, shelter: uuid.UUID) -> None:
    calls: list[str] = []
    workflow = spied(calls, deadline=timedelta(0))
    job_id = enqueue(engine, workflow, shelter, "late", {})

    assert run_all(worker(engine, workflow)) == 1

    job = row(engine, job_id)
    assert (job.state, job.error, job.attempts) == ("timed_out", "deadline", 0)
    assert calls == []


def slow(node: Node) -> Node:
    def step(job: Job, tools: Toolbox) -> Data:
        time.sleep(1.1)
        return node.step(job, tools)

    return replace(node, step=step)


def test_a_job_that_passes_its_deadline_between_nodes_stops(
    engine: Engine, shelter: uuid.UUID
) -> None:
    prepare, work = FAST_DEMO.nodes
    workflow = replace(FAST_DEMO, nodes=(slow(prepare), work), deadline=timedelta(seconds=1))
    job_id = enqueue(engine, workflow, shelter, "slow", {})

    assert run_all(worker(engine, workflow)) == 1

    job = row(engine, job_id)
    assert (job.state, job.error, job.node) == ("timed_out", "deadline", "work")
    assert "done" not in job.data


def test_a_last_node_that_ends_after_the_deadline_gives_timed_out(
    engine: Engine, shelter: uuid.UUID
) -> None:
    prepare, work = FAST_DEMO.nodes
    workflow = replace(FAST_DEMO, nodes=(prepare, slow(work)), deadline=timedelta(seconds=1))
    job_id = enqueue(engine, workflow, shelter, "slow-end", {})

    assert run_all(worker(engine, workflow)) == 1

    job = row(engine, job_id)
    assert (job.state, job.error, job.node) == ("timed_out", "deadline", None)
    assert job.finished_at is not None
    assert job.locked_until is None


def test_a_node_that_fails_after_the_deadline_gives_timed_out(
    engine: Engine, shelter: uuid.UUID
) -> None:
    prepare, work = FAST_DEMO.nodes
    workflow = replace(FAST_DEMO, nodes=(prepare, slow(work)), deadline=timedelta(seconds=1))
    job_id = enqueue(engine, workflow, shelter, "slow-fail", {"fail_attempts": 99})

    assert run_all(worker(engine, workflow)) == 1

    job = row(engine, job_id)
    assert (job.state, job.error, job.attempts) == ("timed_out", "deadline", 1)
    assert job.finished_at is not None
