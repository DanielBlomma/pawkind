"""B-28: the start and the state of the AI draft of a campaign of a shelter."""

from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select, update
from sqlalchemy.orm import Session

from app.db.models import Campaign, WorkflowRun
from app.shelter_campaigns import draft_contract as contract
from tests.api.shelter_campaigns import FACTS, PARTS, add_photo, create, member, path, publish
from tests.api.signup import new_shelter

AI_PARTS = {"title": "Milo needs you", "story": "Meet Milo, a cat.", "need": "For the eye."}


def jobs(engine: Engine) -> list[WorkflowRun]:
    with Session(engine) as session:
        return list(
            session.scalars(select(WorkflowRun).where(WorkflowRun.kind == "campaign_draft"))
        )


def set_job(engine: Engine, **values: Any) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(WorkflowRun).values(**values))


def started(client: TestClient, engine: Engine) -> tuple[TestClient, str]:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    response = staff.post(path(campaign, end="/draft"))
    assert (response.status_code, response.json()) == (200, {"state": "in_progress", "parts": None})
    return staff, campaign


def test_the_start_adds_one_job_with_the_facts_of_the_revision(
    client: TestClient, engine: Engine
) -> None:
    staff, campaign = started(client, engine)
    again = staff.post(path(campaign, end="/draft"))

    assert again.json()["state"] == "in_progress"
    [job] = jobs(engine)
    with Session(engine) as session:
        campaign_id = session.scalar(select(Campaign.id).where(Campaign.slug == campaign))
    assert job.kind == contract.KIND == "campaign_draft"
    assert (job.state, job.node, job.max_attempts) == ("queued", "draft", 3)
    assert job.idempotency_key == f"campaign_draft:{campaign_id}"
    assert job.data == {"locale": "en", "facts": FACTS}
    assert job.deadline_at - job.created_at == timedelta(seconds=30)


@pytest.mark.parametrize(
    ("values", "expected"),
    [
        (
            {"state": "succeeded", "data": {"draft": {"source": "model", "parts": AI_PARTS}}},
            {"state": "ai_ready", "parts": AI_PARTS},
        ),
        (
            {"state": "succeeded", "data": {"draft": {"source": "template", "parts": AI_PARTS}}},
            {"state": "template", "parts": None},
        ),
        ({"state": "failed"}, {"state": "template", "parts": None}),
        ({"state": "timed_out"}, {"state": "template", "parts": None}),
        ({"state": "running"}, {"state": "in_progress", "parts": None}),
    ],
)
def test_the_state_of_the_job(
    client: TestClient, engine: Engine, values: dict[str, Any], expected: dict[str, Any]
) -> None:
    staff, campaign = started(client, engine)
    set_job(engine, **values)

    response = staff.get(path(campaign, end="/draft"))
    assert (response.status_code, response.json()) == (200, expected)


@pytest.mark.parametrize("state", ["queued", "running"])
def test_a_job_after_its_deadline_gives_the_template(
    client: TestClient, engine: Engine, state: str
) -> None:
    staff, campaign = started(client, engine)
    set_job(engine, state=state, deadline_at=func.now() - timedelta(seconds=1))

    assert staff.get(path(campaign, end="/draft")).json() == {"state": "template", "parts": None}


def test_no_started_draft_gives_404(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]

    response = staff.get(path(campaign, end="/draft"))
    assert (response.status_code, response.json()) == (404, {"detail": "No draft"})


def test_a_campaign_that_is_not_a_draft_gets_no_ai_draft(
    client: TestClient, engine: Engine
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    add_photo(staff, campaign)
    assert publish(staff, campaign, 1).status_code == 200

    response = staff.post(path(campaign, end="/draft"))
    assert (response.status_code, response.json()) == (
        409,
        {"detail": "Only a draft can get an AI draft"},
    )
    assert jobs(engine) == []


def test_the_job_gets_the_facts_and_never_the_body(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]

    body = {"facts": {**FACTS, "animal_name": "Rex"}, "parts": PARTS, "tools": ["publish"]}
    assert staff.post(path(campaign, end="/draft"), json=body).status_code == 200
    [job] = jobs(engine)
    assert job.data == {"locale": "en", "facts": FACTS}


def test_a_shelter_that_waits_for_review_cannot_start(client: TestClient, engine: Engine) -> None:
    waiting, shelter = new_shelter(client)

    response = waiting.post(path("any", shelter, "/draft"))
    assert (response.status_code, response.json()) == (403, {"detail": "Waiting for review"})
