"""The documented command starts a worker in a new process, and the worker does a demo job."""

import os
import subprocess
import sys
import time
import uuid
from pathlib import Path

from sqlalchemy import URL, Engine

from tests.jobs import row
from workflows.demo import DEMO
from workflows.queue import enqueue

WORKFLOWS_DIR = Path(__file__).resolve().parents[1]


def test_python_m_workflows_runs_the_demo_job(
    db_url: URL, engine: Engine, shelter: uuid.UUID
) -> None:
    job_id = enqueue(engine, DEMO, shelter, "command", {})
    env = {
        **os.environ,
        "PYTHONPATH": "../api",
        "DATABASE_URL": db_url.render_as_string(False),
    }
    process = subprocess.Popen(
        [sys.executable, "-m", "workflows"], cwd=WORKFLOWS_DIR, env=env, stdout=subprocess.PIPE
    )
    try:
        for _ in range(100):
            if row(engine, job_id).state == "succeeded" or process.poll() is not None:
                break
            time.sleep(0.2)
        assert row(engine, job_id).state == "succeeded"
    finally:
        process.terminate()
        process.wait(10)
