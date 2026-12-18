"""Only None ends a run. Each other node name, also an empty name, is a node that runs."""

import uuid
from dataclasses import replace

from sqlalchemy import Engine

from tests.jobs import FAST_DEMO, row, run_all, spied, worker
from workflows.queue import enqueue


def test_a_node_with_an_empty_name_runs(engine: Engine, shelter: uuid.UUID) -> None:
    calls: list[str] = []
    prepare, work = spied(calls).nodes
    nodes = (replace(prepare, next=""), replace(work, name=""))
    workflow = replace(FAST_DEMO, nodes=nodes)
    job_id = enqueue(engine, workflow, shelter, "empty-name", {})

    assert run_all(worker(engine, workflow)) == 1

    job = row(engine, job_id)
    assert (job.state, job.node) == ("succeeded", None)
    assert job.finished_at is not None
    assert calls == ["prepare", "work"]
