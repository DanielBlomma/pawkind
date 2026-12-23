"""B-66 task 1: the approval of a complete editor campaign gives a public campaign with the place
of the shelter, the photo and the story in en and ms. The text in the other language is the
original text until task 2 adds the translation (#3242).
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app import adoption
from app.db.models import Campaign
from tests.api.moderation import moderator_of, report
from tests.api.shelter_campaigns import PARTS, add_photo, create, edit, member, path, publish
from tests.api.test_adoption_model import TEST_MODEL
from tests.api.test_contract import assert_agrees_with_the_schema


def sent(client: TestClient, engine: Engine) -> tuple[TestClient, str, str]:
    """A member, its campaign in Malay with one photo in review, and the id of the photo."""
    staff = member(client, engine)
    campaign = create(staff, locale="ms")["id"]
    assert edit(staff, campaign).status_code == 201
    photo = add_photo(staff, campaign)
    assert publish(staff, campaign, 2).status_code == 200
    return staff, campaign, photo


def with_cause(engine: Engine, campaign: str) -> None:
    """The type of help is an open question to Daniel (B-66), so the test sets it."""
    with Session(engine) as session, session.begin():
        session.execute(update(Campaign).where(Campaign.slug == campaign).values(cause="medical"))


def test_the_approval_gives_a_public_campaign(client: TestClient, engine: Engine) -> None:
    _, campaign, photo = sent(client, engine)
    with_cause(engine, campaign)

    approved = moderator_of(client, engine).post(f"/moderation/campaigns/{campaign}/approve")

    assert approved.status_code == 204, approved.text
    page = client.get(f"/campaigns/{campaign}")
    assert_agrees_with_the_schema("/campaigns/{campaign_id}", page)
    found = page.json()
    assert found["shelter"]["location"] == "selangor"
    assert found["animal"]["image"] == f"/campaigns/{campaign}/photos/{photo}"
    assert client.get(found["animal"]["image"]).status_code == 200
    assert found["name"] == {"en": PARTS["title"], "ms": PARTS["title"]}
    assert found["story"] == {"en": PARTS["story"], "ms": PARTS["story"]}
    assert found["purpose"] == {"en": PARTS["need"], "ms": PARTS["need"]}
    assert found["verified"] is False
    assert found["verification"] == {
        "en": "The PawKind moderator approved this campaign.",
        "ms": "Moderator PawKind telah meluluskan kempen ini.",
    }


def test_discover_finds_it_in_each_language(client: TestClient, engine: Engine) -> None:
    _, campaign, _ = sent(client, engine)
    with_cause(engine, campaign)
    moderator = moderator_of(client, engine)
    assert moderator.post(f"/moderation/campaigns/{campaign}/approve").status_code == 204

    for locale in ("en", "ms"):
        listed = client.get("/campaigns", params={"locale": locale, "q": "Milo see"})
        assert listed.status_code == 200
        assert [card["id"] for card in listed.json()] == [campaign]


def test_a_sent_campaign_keeps_its_last_photo(client: TestClient, engine: Engine) -> None:
    staff, campaign, photo = sent(client, engine)

    response = staff.delete(path(campaign, end=f"/photos/{photo}"))

    assert (response.status_code, response.json()) == (
        409,
        {"detail": "The campaign needs its last photo"},
    )
    second = add_photo(staff, campaign)
    assert staff.delete(path(campaign, end=f"/photos/{second}")).status_code == 204


def test_a_malay_story_has_the_same_label_in_the_queue_and_on_the_public_page(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The adoption model reads the stored story, not the display fallback (fix of the buddy)."""
    monkeypatch.setattr(adoption, "MODEL", {**TEST_MODEL, "terms": {"kucing": [1.0, 3.0]}})
    staff = member(client, engine)
    campaign = create(staff, locale="ms")["id"]
    add_photo(staff, campaign)
    with_cause(engine, campaign)
    assert publish(staff, campaign, 1).status_code == 200
    moderator = moderator_of(client, engine)
    assert moderator.post(f"/moderation/campaigns/{campaign}/approve").status_code == 204
    assert report(client, campaign) == 204
    queue = moderator.get("/moderation/queue").json()
    entry = next(item for item in queue["reported"] if item["id"] == campaign)
    detail = client.get(f"/campaigns/{campaign}").json()
    assert detail["story"]["ms"] == "Milo ialah seekor kucing. Umur: 2 years."
    assert detail["needs_extra_help"] == entry["needs_extra_help"]
