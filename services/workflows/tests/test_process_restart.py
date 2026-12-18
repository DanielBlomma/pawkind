"""Criterion 2: a job continues after a restart of the worker process, also after SIGKILL."""

import signal
import uuid

import pytest
from sqlalchemy import URL, Engine

from tests.process import in_work, output, start, wait_for
from workflows.demo import DEMO
from workflows.queue import enqueue


@pytest.mark.parametrize("stop", [signal.SIGKILL, signal.SIGTERM])
def test_a_new_worker_process_finishes_the_job_of_a_stopped_process(
    db_url: URL, engine: Engine, shelter: uuid.UUID, stop: signal.Signals
) -> None:
    job_id = enqueue(engine, DEMO, shelter, f"restart-{stop.name}", {"text": "one two"})

    first = start(db_url, slow=30)
    assert in_work(wait_for(engine, job_id, in_work))
    first.send_signal(stop)
    first.wait(10)
    stopped = wait_for(engine, job_id, lambda job: False, seconds=0.5)
    assert (stopped.state, stopped.node, stopped.attempts) == ("running", "work", 1)

    second = start(db_url, slow=0)
    try:
        job = wait_for(engine, job_id, lambda job: job.state != "running")
    finally:
        output(second)

    assert (job.state, job.attempts, job.error) == ("succeeded", 2, None)
    assert job.data == {"text": "one two", "words": 2, "prepared": True, "done": True}
    # "prepare" ran one time only: the second process started at the node "work".
    runs = [(entry["node"], entry["attempt"], entry["result"]) for entry in job.history]
    assert runs == [("prepare", 1, "ok"), ("work", 2, "ok")]
