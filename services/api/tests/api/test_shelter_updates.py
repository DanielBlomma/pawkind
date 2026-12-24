"""B-32 T1: the API keeps a progress update only after the approval of a member, and the public
campaign page shows only these updates (criterion 1)."""

from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import AuditEvent, Member, ProgressUpdate
from tests.api.shelter_campaigns import (
    SHELTER,
    add_photo,
    create,
    member,
    publish,
    set_review_status,
)
from tests.api.updates import CAMPAIGN, TEXT, post_update, public_updates, update_counts


def malaysia_today() -> str:
    return (datetime.now(UTC) + timedelta(hours=8)).date().isoformat()


def test_an_approved_update_is_public_with_its_audit_event(
    client: TestClient, engine: Engine
) -> None:
    before = public_updates(client, CAMPAIGN)
    response = post_update(member(client, engine), SHELTER, CAMPAIGN, text=f"  {TEXT}\n")
    assert response.status_code == 201, response.text
    today = malaysia_today()
    assert response.json() == {"date": today, "locale": "en", "text": TEXT}
    # The page of each language shows the text as the shelter wrote it, newest first.
    assert public_updates(client, CAMPAIGN) == [
        {"date": today, "text": {"en": TEXT, "ms": TEXT}, "locale": "en"},
        *before,
    ]
    with Session(engine) as session:
        query = select(ProgressUpdate, AuditEvent, Member).where(
            ProgressUpdate.text == {"en": TEXT},
            AuditEvent.target_id == ProgressUpdate.id,
            Member.id == AuditEvent.actor_member_id,
        )
        update, event, actor = session.execute(query).one()
    assert (event.action, event.target_type) == ("update.approve", "progress_update")
    assert (actor.email, event.shelter_id) == (f"staff@{SHELTER}.example", update.shelter_id)
    assert event.created_at is not None


@pytest.mark.parametrize(
    "approved", [{}, {"approved": False}, {"approved": None}, {"approved": 1}, {"approved": "true"}]
)
def test_an_update_without_approval_is_not_kept_and_not_public(
    client: TestClient, engine: Engine, approved: dict[str, Any]
) -> None:
    writer = member(client, engine)
    before, counts = public_updates(client, CAMPAIGN), update_counts(engine)
    body = {"locale": "en", "text": TEXT, **approved}
    response = writer.post(f"/shelters/{SHELTER}/campaigns/{CAMPAIGN}/updates", json=body)
    assert response.status_code == 422
    assert update_counts(engine) == counts
    assert public_updates(client, CAMPAIGN) == before


@pytest.mark.parametrize(
    ("text", "status"),
    [("", 422), ("   ", 422), ("a\x00b", 422), ("x" * 1001, 422), ("x" * 1000, 201)],
)
def test_the_text_has_1_to_1000_characters(
    client: TestClient, engine: Engine, text: str, status: int
) -> None:
    assert post_update(member(client, engine), SHELTER, CAMPAIGN, text=text).status_code == status


def test_a_malay_update_shows_on_both_pages_with_its_language(
    client: TestClient, engine: Engine
) -> None:
    writer = member(client, engine)
    assert (
        post_update(writer, SHELTER, CAMPAIGN, locale="ms", text="Bella sihat.").status_code == 201
    )
    first, *seed = public_updates(client, CAMPAIGN)
    assert (first["text"], first["locale"]) == ({"en": "Bella sihat.", "ms": "Bella sihat."}, "ms")
    # A seed update has a text in each language, so it has no single language.
    assert seed and {update["locale"] for update in seed} == {None}


def test_only_a_published_campaign_gets_updates(client: TestClient, engine: Engine) -> None:
    writer = member(client, engine)
    draft = create(writer)["id"]
    in_review = create(writer)["id"]
    add_photo(writer, in_review)
    assert publish(writer, in_review, 1).status_code == 200
    counts = update_counts(engine)
    for campaign in (draft, in_review):
        response = post_update(writer, SHELTER, campaign)
        assert (response.status_code, response.json()) == (
            409,
            {"detail": "Only a published campaign gets updates"},
        )
        assert client.get(f"/campaigns/{campaign}").status_code == 404
    assert update_counts(engine) == counts


@pytest.mark.parametrize(
    ("status", "detail"),
    [("waiting_for_review", "Waiting for review"), ("rejected", "Shelter rejected")],
)
def test_a_shelter_that_is_not_approved_adds_no_update(
    client: TestClient, engine: Engine, status: str, detail: str
) -> None:
    writer = member(client, engine)
    set_review_status(engine, SHELTER, status)
    counts = update_counts(engine)
    response = post_update(writer, SHELTER, CAMPAIGN)
    assert (response.status_code, response.json()) == (403, {"detail": detail})
    assert update_counts(engine) == counts


def test_without_login_no_update(client: TestClient, engine: Engine) -> None:
    counts = update_counts(engine)
    for shelter in (SHELTER, "paws-haven-kl"):
        response = post_update(client, shelter, CAMPAIGN if shelter == SHELTER else "milo-vaccines")
        assert (response.status_code, response.json()) == (401, {"detail": "Login required"})
    assert update_counts(engine) == counts
