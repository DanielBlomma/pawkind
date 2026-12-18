"""Helpers for the tests that start the worker in a new process (tests/slow_worker.py)."""

import os
import subprocess
import sys
import time
import uuid
from collections.abc import Callable
from pathlib import Path
from typing import Any

from sqlalchemy import URL, Engine, Row

from tests.jobs import row

WORKFLOWS_DIR = Path(__file__).resolve().parents[1]
APP_NAME = "pawkind-worker-test"


def start(db_url: URL, slow: float, lease: float = 3) -> subprocess.Popen[str]:
    env = {
        **os.environ,
        "PYTHONPATH": "../api:.",
        "DATABASE_URL": db_url.render_as_string(False),
        "PGAPPNAME": APP_NAME,
        "SLOW_SECONDS": str(slow),
        "LEASE_SECONDS": str(lease),
    }
    command = [sys.executable, "-m", "tests.slow_worker"]
    return subprocess.Popen(
        command,
        cwd=WORKFLOWS_DIR,
        env=env,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )


def wait_for(
    engine: Engine, job_id: uuid.UUID, done: Callable[[Row[Any]], bool], seconds: float = 20
) -> Row[Any]:
    end = time.monotonic() + seconds
    while not done(job := row(engine, job_id)) and time.monotonic() < end:
        time.sleep(0.1)
    return job


def in_work(job: Row[Any]) -> bool:
    """True when "prepare" has its checkpoint and a worker runs the node "work"."""
    return bool(job.state == "running" and job.node == "work")


def output(process: subprocess.Popen[str]) -> str:
    """Stop the process if it runs, and give its stdout and stderr."""
    if process.poll() is None:
        process.terminate()
    stdout, stderr = process.communicate(timeout=10)
    return stdout + stderr
