"""Criterion 1: the retry limit of the workflow is the number of tries, also at the edges."""

import uuid
from dataclasses import replace

import pytest
from sqlalchemy import Engine

from tests.jobs import FAST_DEMO, row, run_all, worker
from workflows.queue import enqueue


def tries(history: list[dict[str, object]]) -> list[tuple[object, object]]:
    return [(entry["attempt"], entry["result"]) for entry in history if entry["node"] == "work"]


@pytest.mark.parametrize("limit", [1, 5])
def test_a_job_that_always_fails_stops_at_the_limit_of_its_workflow(
    engine: Engine, shelter: uuid.UUID, limit: int
) -> None:
    workflow = replace(FAST_DEMO, max_attempts=limit)
    job_id = enqueue(engine, workflow, shelter, "always", {"fail_attempts": 99})

    assert run_all(worker(engine, workflow)) == limit

    job = row(engine, job_id)
    assert (job.state, job.attempts, job.error) == ("failed", limit, "DemoFailure")
    assert tries(job.history) == [(n, "error") for n in range(1, limit + 1)]


@pytest.mark.parametrize("limit", [1, 5])
def test_a_job_that_succeeds_on_the_last_try_ends_as_succeeded(
    engine: Engine, shelter: uuid.UUID, limit: int
) -> None:
    workflow = replace(FAST_DEMO, max_attempts=limit)
    job_id = enqueue(engine, workflow, shelter, "last-try", {"fail_attempts": limit - 1})

    assert run_all(worker(engine, workflow)) == limit

    job = row(engine, job_id)
    assert (job.state, job.attempts, job.error, job.node) == ("succeeded", limit, None, None)
    assert job.data["done"] is True
    assert tries(job.history)[-1] == (limit, "ok")
