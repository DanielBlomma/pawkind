"""B-139 criteria 1 and 5 (the API): the Share kit of a published campaign, only for the shelter.

Everyone gets the Share kit of a published seed campaign of the demo shelter (#2595).
"""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.auth.scope import DEMO_SHELTER
from app.db.models import Campaign
from tests.api.donors import donor_of
from tests.api.login import client_of
from tests.api.share_kit import WEB, jobs, published, ready, retry, set_job, share_kit, texts
from tests.api.shelter_campaigns import add_photo, create, member, publish

IN_PROGRESS = (200, {"state": "in_progress", "texts": None, "facts_locale": None})
NOT_PUBLISHED = (409, {"detail": "Only a published campaign has a Share kit"})


@pytest.fixture(autouse=True)
def web_url(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("WEB_URL", f"{WEB}/")


def answer(response: object) -> tuple[int, object]:
    return response.status_code, response.json()  # type: ignore[attr-defined]


def test_a_published_campaign_gets_its_6_texts(client: TestClient, engine: Engine) -> None:
    staff, campaign = published(client, engine)
    assert answer(share_kit(staff, campaign)) == IN_PROGRESS

    [job] = jobs(engine)
    with Session(engine) as session:
        campaign_id = session.scalar(select(Campaign.id).where(Campaign.slug == campaign))
    assert (job.kind, job.node, job.state) == ("share_kit", "share_kit", "queued")
    assert job.max_attempts == 3
    assert job.idempotency_key == f"share_kit:{campaign_id}"
    assert job.deadline_at - job.run_after == timedelta(seconds=30)
    facts = {"animal_name": "Milo", "species": "cat", "care_need": "an eye operation"}
    links = {locale: f"{WEB}/{locale}/campaigns/{campaign}" for locale in ("en", "ms")}
    assert job.data == {"locale": "en", "facts": {**facts, "target": 1200.0}, "links": links}

    set_job(engine, state="succeeded", data={**job.data, "share_kit": {"texts": texts(campaign)}})
    response = share_kit(staff, campaign)
    assert answer(response) == (200, ready(campaign))
    pairs = {(text["network"], text["locale"]) for text in response.json()["texts"]}
    assert len(pairs) == 6


@pytest.mark.parametrize("status", ["draft", "in_review"])
def test_a_draft_and_a_campaign_in_review_get_409_and_no_job(
    client: TestClient, engine: Engine, status: str
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    if status == "in_review":
        add_photo(staff, campaign)
        assert publish(staff, campaign, 1).status_code == 200

    assert answer(share_kit(staff, campaign)) == NOT_PUBLISHED
    assert answer(retry(staff, campaign)) == NOT_PUBLISHED
    assert jobs(engine) == []


@pytest.mark.parametrize("campaign", ["tompok-skin-treatment", "gebu-dental-care"])
def test_a_demo_draft_and_a_demo_campaign_in_review_get_409(
    client: TestClient, engine: Engine, campaign: str
) -> None:
    assert answer(share_kit(client, campaign, DEMO_SHELTER)) == NOT_PUBLISHED
    assert answer(retry(client, campaign, DEMO_SHELTER)) == NOT_PUBLISHED
    assert jobs(engine) == []


def test_another_shelter_gets_no_share_kit(client: TestClient, engine: Engine) -> None:
    _, campaign = published(client, engine)
    other = client_of(client, engine, "johor-furry-friends")
    no_access = (403, {"detail": "No access to this shelter"})

    for call in (share_kit, retry):
        assert answer(call(other, campaign)) == no_access
        assert answer(call(other, campaign, "johor-furry-friends")) == (
            404,
            {"detail": "Campaign not found"},
        )
        assert answer(call(client, campaign)) == (401, {"detail": "Login required"})
    assert jobs(engine) == []


def test_a_demo_seed_campaign_gets_its_share_kit_without_login(
    client: TestClient, engine: Engine
) -> None:
    campaign = "milo-vaccines"
    assert answer(share_kit(client, campaign, DEMO_SHELTER)) == IN_PROGRESS

    [job] = jobs(engine)
    care_need = "Pays for Milo's first two vaccines and a health check."
    facts = {"animal_name": "Milo", "species": "cat", "care_need": care_need, "target": 500.0}
    links = {locale: f"{WEB}/{locale}/campaigns/{campaign}" for locale in ("en", "ms")}
    assert job.data == {"locale": "en", "facts": facts, "links": links}

    set_job(engine, state="succeeded", data={**job.data, "share_kit": {"texts": texts(campaign)}})
    expected = (200, ready(campaign))
    assert answer(share_kit(client, campaign, DEMO_SHELTER)) == expected
    assert answer(retry(client, campaign, DEMO_SHELTER)) == expected


def test_a_campaign_of_the_demo_tab_has_no_share_kit(client: TestClient, engine: Engine) -> None:
    """A campaign that the demo shelter makes in the browser tab is not in the API (#2366)."""
    for call in (share_kit, retry):
        response = call(client, "demo-draft-1", DEMO_SHELTER)
        assert answer(response) == (404, {"detail": "Campaign not found"})
    assert jobs(engine) == []


def test_a_donor_account_gets_no_demo_share_kit(client: TestClient, engine: Engine) -> None:
    donor = donor_of(client)
    for call in (share_kit, retry):
        response = call(donor, "milo-vaccines", DEMO_SHELTER)
        assert answer(response) == (403, {"detail": "No access to this shelter"})
    assert jobs(engine) == []
