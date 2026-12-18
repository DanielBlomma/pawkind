"""Criterion 4: each run has a history with the nodes, the times and the results, no secrets."""

import json
import uuid
from dataclasses import replace
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import Engine

from tests.jobs import FAST_DEMO, row, run_all, worker
from workflows.model import Data, Job, Node
from workflows.queue import enqueue
from workflows.tools import Toolbox

# A value that the history must never show. The test makes it at run time.
PLANTED = f"planted-{uuid.uuid4().hex}"


def test_each_node_run_gets_one_entry_with_its_times_and_result(
    engine: Engine, shelter: uuid.UUID
) -> None:
    job_id = enqueue(engine, FAST_DEMO, shelter, "history", {"fail_attempts": 1})

    before = datetime.now(UTC)
    assert run_all(worker(engine)) == 2
    after = datetime.now(UTC)

    history = row(engine, job_id).history
    short = [(e["node"], e["attempt"], e["result"], e["error"]) for e in history]
    assert short == [
        ("prepare", 1, "ok", None),
        ("work", 1, "error", "DemoFailure"),
        ("work", 2, "ok", None),
    ]
    assert history[0]["tools"] == [{"tool": "word_count", "outcome": "called"}]
    times = [datetime.fromisoformat(e[key]) for e in history for key in ("started_at", "ended_at")]
    assert times == sorted(times)
    assert all(time.utcoffset() == timedelta(0) for time in times)
    assert all(before <= time <= after for time in times)


class Leak(Exception):
    pass


def leaky(job: Job, tools: Toolbox) -> Data:
    """Put the secret into the result, and into an exception message on the first try."""
    tools.call("word_count", {"text": job.data["text"]})
    if job.attempt == 1:
        raise Leak(f"the key {PLANTED} failed")
    return {**job.data, "echo": PLANTED, "nested": [{"token": PLANTED}]}


def test_a_secret_that_goes_into_a_node_does_not_come_out_in_the_history(
    engine: Engine, shelter: uuid.UUID, capfd: pytest.CaptureFixture[str]
) -> None:
    workflow = replace(FAST_DEMO, nodes=(Node("leaky", leaky, None),))
    data = {"api_key": PLANTED, "text": f"Authorization: Bearer {PLANTED}"}
    job_id = enqueue(engine, workflow, shelter, "secret", data)

    assert run_all(worker(engine, workflow)) == 2

    job = row(engine, job_id)
    assert job.state == "succeeded"
    assert [e["result"] for e in job.history] == ["error", "ok"]
    assert job.history[0]["error"] == "Leak"
    assert PLANTED not in json.dumps(job.history)
    out, err = capfd.readouterr()
    assert PLANTED not in out
    assert PLANTED not in err
