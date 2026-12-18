"""Criterion 3: a second job with the same idempotency key does no work again."""

import uuid

from sqlalchemy import Engine, func, select

from tests.conftest import add_shelter
from tests.jobs import run_all, spied, worker
from workflows.queue import RUNS, enqueue


def count_runs(engine: Engine) -> int:
    with engine.connect() as connection:
        return connection.scalar(select(func.count()).select_from(RUNS)) or 0


def test_the_same_key_gives_the_same_job_and_the_work_runs_one_time(
    engine: Engine, shelter: uuid.UUID
) -> None:
    calls: list[str] = []
    workflow = spied(calls)

    first = enqueue(engine, workflow, shelter, "key-1", {"n": 1})
    second = enqueue(engine, workflow, shelter, "key-1", {"n": 2})
    assert first == second
    assert run_all(worker(engine, workflow)) == 1

    assert enqueue(engine, workflow, shelter, "key-1", {"n": 3}) == first
    assert run_all(worker(engine, workflow)) == 0
    assert calls == ["prepare", "work"]
    assert count_runs(engine) == 1


def test_another_shelter_with_the_same_key_gets_its_own_job(
    engine: Engine, shelter: uuid.UUID
) -> None:
    calls: list[str] = []
    workflow = spied(calls)
    other = add_shelter(engine, "other-shelter")

    first = enqueue(engine, workflow, shelter, "key-1", {})
    second = enqueue(engine, workflow, other, "key-1", {})

    assert first != second
    assert run_all(worker(engine, workflow)) == 2
    assert calls == ["prepare", "work", "prepare", "work"]
