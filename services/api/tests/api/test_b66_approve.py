"""B-66 task 1: the approval of a complete editor campaign gives a public campaign with the place
of the shelter, the photo and the story in en and ms. Here the translation failed, so the
text in the other language is the original text (#3242).
"""

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app import adoption
from app.db.models import Campaign
from tests.api.moderation import moderator_of, report
from tests.api.shelter_campaigns import (
    PARTS,
    add_photo,
    create,
    edit,
    end_translation,
    member,
    path,
    publish,
)
from tests.api.test_adoption_model import TEST_MODEL
from tests.api.test_contract import assert_agrees_with_the_schema

CAUSE = {"cause": "medical"}


def sent(client: TestClient, engine: Engine) -> tuple[TestClient, str, str]:
    """A member, its campaign in Malay with one photo in review, and the id of the photo."""
    staff = member(client, engine)
    campaign = create(staff, locale="ms")["id"]
    assert edit(staff, campaign).status_code == 201
    photo = add_photo(staff, campaign)
    assert publish(staff, campaign, 2).status_code == 200
    end_translation(engine, campaign)
    return staff, campaign, photo


def approve(moderator: TestClient, campaign: str, body: object = CAUSE) -> Response:
    """The approval of the moderator, with the type of help that it selects (choice 1A)."""
    return moderator.post(f"/moderation/campaigns/{campaign}/approve", json=body)


def status_and_cause(engine: Engine, campaign: str) -> tuple[str, str | None]:
    with Session(engine) as session:
        found = session.scalars(select(Campaign).where(Campaign.slug == campaign)).one()
        return found.status, found.cause


def test_an_approval_without_a_type_of_help_is_refused(client: TestClient, engine: Engine) -> None:
    _, campaign, _ = sent(client, engine)
    moderator = moderator_of(client, engine)

    refused = approve(moderator, campaign, None)

    assert (refused.status_code, refused.json()) == (422, {"detail": "Type of help required"})
    for body in ({}, {"cause": "toys"}):
        assert approve(moderator, campaign, body).status_code == 422, body
    assert status_and_cause(engine, campaign) == ("in_review", None)
    assert client.get(f"/campaigns/{campaign}").status_code == 404


def test_an_approval_with_a_type_of_help_publishes_it(client: TestClient, engine: Engine) -> None:
    _, campaign, _ = sent(client, engine)

    assert approve(moderator_of(client, engine), campaign, {"cause": "food"}).status_code == 204

    assert status_and_cause(engine, campaign) == ("published", "food")
    listed = client.get("/campaigns", params={"cause": "food"}).json()
    assert campaign in [card["id"] for card in listed]


def test_the_approval_gives_a_public_campaign(client: TestClient, engine: Engine) -> None:
    _, campaign, photo = sent(client, engine)

    approved = approve(moderator_of(client, engine), campaign)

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
    # The translation failed, so each language shows the original Malay text (#3242).
    assert (found["original_locale"], found["translated"]) == ("ms", False)
    assert found["cause"] == "medical"
    assert found["verified"] is False
    assert found["verification"] == {
        "en": "The PawKind moderator approved this campaign.",
        "ms": "Moderator PawKind telah meluluskan kempen ini.",
    }


def test_discover_finds_it_in_each_language(client: TestClient, engine: Engine) -> None:
    _, campaign, _ = sent(client, engine)
    assert approve(moderator_of(client, engine), campaign).status_code == 204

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
    assert publish(staff, campaign, 1).status_code == 200
    end_translation(engine, campaign)
    moderator = moderator_of(client, engine)
    assert approve(moderator, campaign).status_code == 204
    assert report(client, campaign) == 204
    queue = moderator.get("/moderation/queue").json()
    entry = next(item for item in queue["reported"] if item["id"] == campaign)
    detail = client.get(f"/campaigns/{campaign}").json()
    assert detail["story"]["ms"] == "Milo ialah seekor kucing. Umur: 2 years."
    assert detail["needs_extra_help"] == entry["needs_extra_help"]
