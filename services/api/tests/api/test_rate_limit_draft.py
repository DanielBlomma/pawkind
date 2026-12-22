"""B-33 criterion 1: the AI draft endpoint. Each start can make a Gemini job, and each call costs.

Each test proves the normal answer below the limit, and 429 with no new job above it.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.auth.scope import DEMO_SHELTER
from app.db.models import WorkflowRun
from tests.api.limits import WEB_SERVER, from_web, refused, set_limit
from tests.api.shelter_campaigns import create, member, path


def jobs(engine: Engine) -> int | None:
    with Session(engine) as session:
        return session.scalar(select(func.count()).select_from(WorkflowRun))


def test_a_draft_start_above_the_limit_gets_429_and_adds_no_job(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff = member(client, engine)
    first, second = create(staff)["id"], create(staff)["id"]
    set_limit(monkeypatch, "draft_start_member", 1, seconds=3600)
    assert staff.post(path(first, end="/draft")).json()["state"] == "in_progress"
    assert jobs(engine) == 1

    response = staff.post(path(second, end="/draft"))
    assert refused(response, longer_than=3500, at_most=3600)
    assert jobs(engine) == 1


def test_a_draft_start_counts_per_address(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff = member(client, engine)
    first, second = create(staff)["id"], create(staff)["id"]
    set_limit(monkeypatch, "draft_start", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    status = staff.post(path(first, end="/draft"), headers=from_web("203.0.113.1")).status_code
    response = staff.post(path(second, end="/draft"), headers=from_web("203.0.113.1"))
    assert status == 200
    assert refused(response)
    assert jobs(engine) == 1


def test_a_draft_read_above_the_member_limit_gets_429(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    assert staff.post(path(campaign, end="/draft")).status_code == 200
    set_limit(monkeypatch, "draft_read_member", 2)
    assert [staff.get(path(campaign, end="/draft")).status_code for _ in range(2)] == [200, 200]
    assert refused(staff.get(path(campaign, end="/draft")))


def test_the_demo_shelter_draft_read_counts_per_address(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Everyone can read the demo shelter without login, so only the address counts."""
    set_limit(monkeypatch, "draft_read", 2)
    demo = path("milo-vaccines", shelter=DEMO_SHELTER, end="/draft")
    # A campaign of the demo has no AI draft: 404 is the normal answer.
    assert [client.get(demo).status_code for _ in range(2)] == [404, 404]
    assert refused(client.get(demo))
