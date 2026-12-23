"""B-66 task 2: the send starts the translation job, and the moderator sees the translation or the
failure before the approval. No worker runs here: end_translation ends the job as the worker does.
"""

import time
from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select, update
from sqlalchemy.orm import Session

from app.db.models import Campaign, WorkflowRun
from app.shelter_campaigns import translations
from tests.api.moderation import moderator_of
from tests.api.shelter_campaigns import (
    PARTS,
    add_photo,
    create,
    edit,
    end_translation,
    member,
    publish,
    status_of,
)
from tests.api.test_contract import assert_agrees_with_the_schema

CAUSE = {"cause": "medical"}
MS = {"title": "Bantu Milo melihat", "story": "Milo ialah kucing yang tenang.", "need": "RM 1,200."}


def sent(client: TestClient, engine: Engine) -> str:
    """A campaign in English with one photo, sent to the moderator."""
    staff = member(client, engine)
    campaign = create(staff)["id"]
    assert edit(staff, campaign).status_code == 201
    add_photo(staff, campaign)
    assert publish(staff, campaign, 2).status_code == 200
    return str(campaign)


def jobs(engine: Engine) -> list[WorkflowRun]:
    with Session(engine) as session:
        query = select(WorkflowRun).where(WorkflowRun.kind == "campaign_translation")
        return list(session.scalars(query))


def entry(moderator: TestClient, campaign: str) -> Any:
    queue = moderator.get("/moderation/queue")
    assert_agrees_with_the_schema("/moderation/queue", queue)
    return next(item for item in queue.json()["campaigns"] if item["id"] == campaign)


def approve(moderator: TestClient, campaign: str) -> Any:
    return moderator.post(f"/moderation/campaigns/{campaign}/approve", json=CAUSE)


def save_as_the_worker(engine: Engine, campaign: str) -> None:
    """The worker adds the checked Malay parts to the campaign and ends the job."""
    with Session(engine) as session, session.begin():
        found = session.scalars(select(Campaign).where(Campaign.slug == campaign)).one()
        found.name = {**found.name, "ms": MS["title"]}
        found.story = {**(found.story or {}), "ms": MS["story"]}
        found.purpose = {**(found.purpose or {}), "ms": MS["need"]}
    end_translation(engine, campaign, parts=MS, error=None)


def test_the_send_starts_one_translation_job(client: TestClient, engine: Engine) -> None:
    campaign = sent(client, engine)

    [job] = jobs(engine)
    with Session(engine) as session:
        found = session.scalars(select(Campaign).where(Campaign.slug == campaign)).one()
        deadline = session.scalar(select(WorkflowRun.deadline_at - WorkflowRun.created_at))
    assert job.idempotency_key == f"campaign_translation:{found.id}"
    assert (job.state, job.node, job.max_attempts, job.shelter_id) == (
        "queued",
        "translate",
        3,
        found.shelter_id,
    )
    # The job gets only the sent text and its language.
    assert job.data == {"campaign_id": str(found.id), "locale": "en", "parts": PARTS}
    assert deadline is not None and timedelta(minutes=4) < deadline <= timedelta(minutes=5)


def test_the_approval_waits_while_the_translation_runs(client: TestClient, engine: Engine) -> None:
    campaign = sent(client, engine)
    moderator = moderator_of(client, engine)

    item = entry(moderator, campaign)
    refused = approve(moderator, campaign)

    assert (item["locale"], item["translation"]) == ("en", {"state": "pending", "error": None})
    assert (refused.status_code, refused.json()) == (
        409,
        {"detail": "The translation is in progress"},
    )
    assert status_of(engine, campaign) == "in_review"


def test_a_failed_translation_shows_and_the_original_text_is_public(
    client: TestClient, engine: Engine
) -> None:
    campaign = sent(client, engine)
    end_translation(engine, campaign, parts=None, error="rejected")
    moderator = moderator_of(client, engine)

    item = entry(moderator, campaign)
    approved = approve(moderator, campaign)

    assert item["translation"] == {"state": "failed", "error": "rejected"}
    assert item["story"] == {"en": PARTS["story"]}
    assert approved.status_code == 204, approved.text
    page = client.get(f"/campaigns/{campaign}")
    assert_agrees_with_the_schema("/campaigns/{campaign_id}", page)
    found = page.json()
    assert found["story"] == {"en": PARTS["story"], "ms": PARTS["story"]}
    assert (found["original_locale"], found["translated"]) == ("en", False)
    # The Discover card gives the same, so that it can give the lang of the original text.
    cards = client.get("/campaigns")
    assert_agrees_with_the_schema("/campaigns", cards)
    card = next(item for item in cards.json() if item["id"] == campaign)
    assert (card["original_locale"], card["translated"]) == ("en", False)


def test_a_saved_translation_shows_in_the_queue_and_on_the_page(
    client: TestClient, engine: Engine
) -> None:
    campaign = sent(client, engine)
    save_as_the_worker(engine, campaign)
    moderator = moderator_of(client, engine)

    item = entry(moderator, campaign)
    assert approve(moderator, campaign).status_code == 204

    assert item["translation"] == {"state": "ready", "error": None}
    assert item["story"] == {"en": PARTS["story"], "ms": MS["story"]}
    found = client.get(f"/campaigns/{campaign}").json()
    assert found["name"] == {"en": PARTS["title"], "ms": MS["title"]}
    assert found["story"] == {"en": PARTS["story"], "ms": MS["story"]}
    assert found["purpose"] == {"en": PARTS["need"], "ms": MS["need"]}
    assert (found["original_locale"], found["translated"]) == ("en", True)


def test_a_job_after_its_deadline_failed(client: TestClient, engine: Engine) -> None:
    """Also when no worker runs: the moderator can approve with the original text."""
    campaign = sent(client, engine)
    with Session(engine) as session, session.begin():
        session.execute(update(WorkflowRun).values(deadline_at=func.now() - timedelta(seconds=1)))
    moderator = moderator_of(client, engine)

    assert entry(moderator, campaign)["translation"] == {"state": "failed", "error": "deadline"}
    assert approve(moderator, campaign).status_code == 204


def test_a_seed_campaign_has_no_translation(client: TestClient, engine: Engine) -> None:
    moderator = moderator_of(client, engine)
    queue = moderator.get("/moderation/queue").json()

    seeds = [item for item in queue["campaigns"] + queue["reported"] if item["locale"] is None]
    assert all(item["translation"] is None for item in seeds)
    card = client.get("/campaigns").json()[0]
    found = client.get(f"/campaigns/{card['id']}").json()
    assert (found["original_locale"], found["translated"]) == (None, False)
    assert (card["original_locale"], card["translated"]) == (None, False)


def test_the_queue_waits_while_a_translation_runs(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The worker on Cloud Run gets CPU time only during a request (B-81)."""
    campaign = sent(client, engine)
    moderator = moderator_of(client, engine)
    monkeypatch.setattr(translations, "WAIT_SECONDS", 0.6)

    start = time.monotonic()
    moderator.get("/moderation/queue")
    waited = time.monotonic() - start
    end_translation(engine, campaign)
    start = time.monotonic()
    moderator.get("/moderation/queue")

    assert waited >= 0.5
    assert time.monotonic() - start < 0.5
