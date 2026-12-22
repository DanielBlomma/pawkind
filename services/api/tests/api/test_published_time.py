"""B-73 T1: the public campaign API gives the time when each campaign became public."""

from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import Campaign
from tests.api.moderation import moderator_of, report
from tests.api.test_campaign_list import PUBLISHED


def published_at(engine: Engine, slug: str) -> datetime | None:
    with Session(engine) as session:
        return session.scalar(select(Campaign.published_at).where(Campaign.slug == slug))


def test_a_draft_and_a_campaign_in_review_have_no_published_time(
    client: TestClient, engine: Engine
) -> None:
    assert published_at(engine, "tompok-skin-treatment") is None
    assert published_at(engine, "gebu-dental-care") is None


def test_the_approval_of_the_moderator_sets_the_published_time(
    client: TestClient, engine: Engine
) -> None:
    before = datetime.now(UTC)
    approve = moderator_of(client, engine).post("/moderation/campaigns/gebu-dental-care/approve")
    after = datetime.now(UTC)

    assert approve.status_code == 204
    stored = published_at(engine, "gebu-dental-care")
    assert stored is not None and before - timedelta(seconds=5) <= stored <= after
    detail = client.get("/campaigns/gebu-dental-care").json()
    assert datetime.fromisoformat(detail["published_at"]) == stored


def test_the_approval_of_a_reported_campaign_keeps_the_published_time(
    client: TestClient, engine: Engine
) -> None:
    before = published_at(engine, "milo-vaccines")
    assert report(client, "milo-vaccines") == 204

    approve = moderator_of(client, engine).post("/moderation/campaigns/milo-vaccines/approve")

    assert approve.status_code == 204
    assert published_at(engine, "milo-vaccines") == before


def test_the_list_and_the_detail_give_the_published_time(client: TestClient) -> None:
    cards = client.get("/campaigns").json()
    detail = client.get("/campaigns/rimau-eye-treatment").json()

    [rimau] = [c for c in cards if c["id"] == "rimau-eye-treatment"]
    assert detail["published_at"] == rimau["published_at"]
    assert all(datetime.fromisoformat(c["published_at"]) for c in cards)


def test_the_published_time_does_not_change_the_sequence_of_the_list(client: TestClient) -> None:
    cards = client.get("/campaigns").json()
    times = [c["published_at"] for c in cards]

    assert [c["id"] for c in cards] == PUBLISHED
    # The seed times are not in the list sequence, so a sort by time gives a different list.
    assert times != sorted(times) and times != sorted(times, reverse=True)
