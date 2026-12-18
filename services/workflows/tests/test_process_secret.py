"""Criterion 4: a secret in a job does not go into the history or the logs of the worker,
also when the database connection stops during a checkpoint."""

import json
import uuid

from sqlalchemy import URL, Engine, text

from tests.process import APP_NAME, in_work, output, start, wait_for
from workflows.demo import DEMO
from workflows.queue import enqueue

STOP_WORKER_CONNECTIONS = text(
    "SELECT count(pg_terminate_backend(pid)) FROM pg_stat_activity"
    " WHERE datname = current_database() AND application_name = :name"
)


def test_a_lost_database_connection_does_not_write_the_secret_to_the_logs(
    db_url: URL, engine: Engine, shelter: uuid.UUID
) -> None:
    # Short and first in the text, so that a cut copy of the data also shows it.
    marker = f"zq{uuid.uuid4().hex[:6]}"
    job_id = enqueue(engine, DEMO, shelter, "lost-connection", {"text": f"{marker} hello"})

    first = start(db_url, slow=2, lease=5)
    assert in_work(wait_for(engine, job_id, in_work))
    with engine.begin() as connection:
        assert connection.scalar(STOP_WORKER_CONNECTIONS, {"name": APP_NAME}) >= 1
    first.wait(15)
    first_log = output(first)

    second = start(db_url, slow=0, lease=5)
    try:
        job = wait_for(engine, job_id, lambda job: job.state != "running", seconds=30)
    finally:
        second_log = output(second)

    assert (job.state, job.error) == ("succeeded", None)
    assert marker not in json.dumps(job.history)
    assert marker not in first_log
    assert marker not in second_log
