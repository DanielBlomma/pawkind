"""B-81: a draft request waits while the job is in progress, because on Cloud Run the worker in
the same container has CPU only during a request."""

import threading
import time

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.shelter_campaigns import drafts
from tests.api.shelter_campaigns import create, member, path
from tests.api.test_shelter_campaign_ai_draft import AI_PARTS, jobs, set_job, started

AI_DATA = {"draft": {"source": "model", "parts": AI_PARTS}}


def test_get_gives_the_end_state_when_the_job_ends_during_the_wait(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff, campaign = started(client, engine)
    monkeypatch.setattr(drafts, "WAIT_SECONDS", 3.0)
    worker = threading.Timer(0.5, set_job, (engine,), {"state": "succeeded", "data": AI_DATA})
    worker.start()

    start = time.monotonic()
    response = staff.get(path(campaign, end="/draft"))
    worker.join()

    assert response.json() == {"state": "ai_ready", "parts": AI_PARTS}
    assert 0.5 <= time.monotonic() - start < 2


def test_get_gives_in_progress_after_the_wait_when_no_worker_runs(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff, campaign = started(client, engine)
    monkeypatch.setattr(drafts, "WAIT_SECONDS", 0.6)

    start = time.monotonic()
    response = staff.get(path(campaign, end="/draft"))

    assert response.json() == {"state": "in_progress", "parts": None}
    assert 0.6 <= time.monotonic() - start < 2


def finish_first_job(engine: Engine) -> None:
    """A worker: it waits for the committed job, then ends it with an AI draft."""
    end = time.monotonic() + 3
    while not jobs(engine) and time.monotonic() < end:
        time.sleep(0.05)
    set_job(engine, state="succeeded", data=AI_DATA)


def test_post_commits_the_job_before_the_wait(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    monkeypatch.setattr(drafts, "WAIT_SECONDS", 3.0)
    worker = threading.Thread(target=finish_first_job, args=(engine,))
    worker.start()

    response = staff.post(path(campaign, end="/draft"))
    worker.join()

    assert response.json() == {"state": "ai_ready", "parts": AI_PARTS}
