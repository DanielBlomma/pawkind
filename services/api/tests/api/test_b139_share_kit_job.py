"""B-139: one Share kit job for each campaign, its failed state and the try again."""

from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, text

from app.auth.scope import DEMO_SHELTER
from tests.api.limits import refused, set_limit
from tests.api.share_kit import WEB, jobs, published, ready, retry, set_job, share_kit, texts

FAILED = {"state": "failed", "texts": None, "facts_locale": None}
IN_PROGRESS = {"state": "in_progress", "texts": None, "facts_locale": None}
LATE = func.now() - timedelta(seconds=1)


@pytest.fixture(autouse=True)
def web_url(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("WEB_URL", WEB)


def test_many_calls_add_one_job(client: TestClient, engine: Engine) -> None:
    staff, campaign = published(client, engine)
    with ThreadPoolExecutor(max_workers=4) as pool:
        first = list(pool.map(lambda _: share_kit(staff, campaign).status_code, range(4)))
    later = [share_kit(staff, campaign).json() for _ in range(3)]
    retried = retry(staff, campaign).json()

    assert first == [200] * 4
    assert later == [IN_PROGRESS] * 3
    assert retried == IN_PROGRESS
    [job] = jobs(engine)
    assert (job.state, job.max_attempts) == ("queued", 3)


@pytest.mark.parametrize(
    "values",
    [
        {"state": "failed", "attempts": 3, "error": "ValidationError"},
        {"state": "timed_out", "attempts": 1, "error": "deadline"},
        {"state": "queued", "attempts": 0, "deadline_at": LATE},
        {"state": "running", "attempts": 1, "deadline_at": LATE},
    ],
)
def test_a_failed_job_gives_failed_and_does_not_change_before_a_try_again(
    client: TestClient, engine: Engine, values: dict[str, Any]
) -> None:
    staff, campaign = published(client, engine)
    share_kit(staff, campaign)
    set_job(engine, **values)
    [before] = jobs(engine)

    assert share_kit(staff, campaign).json() == FAILED
    [after] = jobs(engine)
    assert (after.state, after.attempts, after.deadline_at) == (
        before.state,
        before.attempts,
        before.deadline_at,
    )


@pytest.mark.parametrize("state", ["failed", "timed_out", "running"])
def test_a_try_again_runs_the_same_job_again(
    client: TestClient, engine: Engine, state: str
) -> None:
    staff, campaign = published(client, engine)
    share_kit(staff, campaign)
    # "running": a worker still holds the job after its deadline.
    lease = func.now() + timedelta(minutes=1)
    set_job(engine, state=state, attempts=2, error="x", deadline_at=LATE, locked_until=lease)
    [before] = jobs(engine)

    assert retry(staff, campaign).json() == IN_PROGRESS
    [job] = jobs(engine)
    assert job.id == before.id
    assert (job.state, job.node, job.error, job.locked_until) == ("queued", "share_kit", None, None)
    assert (job.attempts, job.max_attempts) == (2, 5)
    assert job.deadline_at - job.run_after == timedelta(seconds=30)


def test_an_old_worker_cannot_change_the_job_after_a_try_again(
    client: TestClient, engine: Engine
) -> None:
    """The guard of each change of a worker (owned() in services/workflows/workflows/store.py)."""
    staff, campaign = published(client, engine)
    share_kit(staff, campaign)
    lease = func.now() + timedelta(minutes=1)
    set_job(engine, state="running", attempts=1, deadline_at=LATE, locked_until=lease)
    retry(staff, campaign)
    owned = (
        "UPDATE workflow_runs SET state = 'succeeded' WHERE state = 'running'"
        " AND attempts = :attempt AND locked_until > now()"
    )

    with engine.begin() as connection:
        assert connection.execute(text(owned), {"attempt": 1}).rowcount == 0
        # A new worker takes the job: its try is 2. The old worker still has try 1.
        connection.execute(
            text(
                "UPDATE workflow_runs SET state = 'running', attempts = 2,"
                " locked_until = now() + interval '1 minute'"
            )
        )
        assert connection.execute(text(owned), {"attempt": 1}).rowcount == 0


@pytest.mark.parametrize("state", ["queued", "succeeded"])
def test_a_try_again_does_not_change_a_job_that_did_not_fail(
    client: TestClient, engine: Engine, state: str
) -> None:
    staff, campaign = published(client, engine)
    share_kit(staff, campaign)
    [job] = jobs(engine)
    data = {**job.data, "share_kit": {"texts": texts(campaign)}}
    set_job(engine, state=state, attempts=1, data=data)
    [before] = jobs(engine)

    response = retry(staff, campaign).json()
    expected = ready(campaign) if state == "succeeded" else IN_PROGRESS
    assert response == expected
    [after] = jobs(engine)
    assert (after.state, after.max_attempts, after.data) == (state, before.max_attempts, data)


def test_without_web_url_the_share_kit_gives_503_and_no_job(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("WEB_URL")
    for call in (share_kit, retry):
        response = call(client, "milo-vaccines", DEMO_SHELTER)
        expected = (503, {"detail": "Share kit not available"})
        assert (response.status_code, response.json()) == expected
    assert jobs(engine) == []


@pytest.mark.parametrize("call", [share_kit, retry])
def test_each_share_kit_route_has_a_member_limit(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch, call: Any
) -> None:
    staff, campaign = published(client, engine)
    name = "share_kit_member" if call is share_kit else "share_kit_retry_member"
    set_limit(monkeypatch, name, 1)
    assert call(staff, campaign).status_code == 200
    assert refused(call(staff, campaign))


@pytest.mark.parametrize("call", [share_kit, retry])
def test_each_share_kit_route_has_an_address_limit_without_login(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch, call: Any
) -> None:
    name = "share_kit" if call is share_kit else "share_kit_retry"
    set_limit(monkeypatch, name, 1)
    assert call(client, "milo-vaccines", DEMO_SHELTER).status_code == 200
    assert refused(call(client, "putih-food", DEMO_SHELTER))
    assert len(jobs(engine)) == 1
