"""B-33: the review queue marks a possible duplicate (the same story, or the same photo hash), and
the mark never changes a campaign. Only the moderator decides (criterion 4).
"""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, text

from tests.api.malicious import diff, snapshot
from tests.api.moderation import REASON, moderator_of
from tests.api.shelter_campaigns import FACTS, PARTS, SHELTER, add_photo, member, path, status_of
from tests.api.test_contract import assert_agrees_with_the_schema

OTHER = "paws-haven-kl"  # Another approved seed shelter.
PHOTO = "ab" * 32
STORY = "Milo is a calm cat."


@pytest.fixture
def staff(client: TestClient, engine: Engine) -> dict[str, TestClient]:
    """A logged-in member of each of the two shelters."""
    return {shelter: member(client, engine, shelter) for shelter in (SHELTER, OTHER)}


def to_review(staff: TestClient, shelter: str, story: str, photo: str | None = None) -> str:
    """A campaign of the editor in review, with the story and the photo hash."""
    body: dict[str, Any] = {"locale": "en", "facts": FACTS, "parts": {**PARTS, "story": story}}
    if photo:
        body["photo_sha256"] = photo
    made = staff.post(f"/shelters/{shelter}/campaigns", json=body)
    assert made.status_code == 201, made.text
    slug = made.json()["id"]
    add_photo(staff, slug, shelter)
    published = staff.post(path(slug, shelter, "/publish"), json={"revision": 2})
    assert published.status_code == 200, published.text
    return str(slug)


def queue(client: TestClient, engine: Engine) -> dict[str, list[Any]]:
    response = moderator_of(client, engine).get("/moderation/queue")
    assert response.status_code == 200
    assert_agrees_with_the_schema("/moderation/queue", response)
    items = response.json()["campaigns"] + response.json()["reported"]
    return {c["id"]: [(d["reason"], d["campaign"]["id"]) for d in c["duplicates"]] for c in items}


def test_the_same_story_with_other_spaces_and_case_is_a_possible_duplicate(
    client: TestClient, engine: Engine, staff: dict[str, TestClient]
) -> None:
    first = to_review(staff[SHELTER], SHELTER, STORY)
    second = to_review(staff[OTHER], OTHER, "milo  IS a\u00a0\u00a0calm\tcat.")
    other = to_review(staff[OTHER], OTHER, "Milo is a calm dog.")

    found = queue(client, engine)

    assert found[first] == [("story", second)]
    assert found[second] == [("story", first)]
    assert found[other] == []


def test_the_same_photo_hash_is_a_possible_duplicate(
    client: TestClient, engine: Engine, staff: dict[str, TestClient]
) -> None:
    first = to_review(staff[SHELTER], SHELTER, "A story.", PHOTO)
    second = to_review(staff[OTHER], OTHER, "Another story.", PHOTO)
    other = to_review(staff[OTHER], OTHER, "A third story.", "cd" * 32)

    found = queue(client, engine)

    assert found[first] == [("photo", second)]
    assert found[second] == [("photo", first)]
    assert found[other] == []


def test_a_campaign_without_a_story_still_matches_by_photo(
    client: TestClient, engine: Engine, staff: dict[str, TestClient]
) -> None:
    first = to_review(staff[SHELTER], SHELTER, STORY, PHOTO)
    second = to_review(staff[OTHER], OTHER, "Another story.", PHOTO)
    with engine.begin() as connection:
        connection.execute(
            text("UPDATE campaigns SET story = 'null' WHERE slug = :s"), {"s": first}
        )

    found = queue(client, engine)

    assert found[first] == [("photo", second)]
    assert found[second] == [("photo", first)]


def test_a_published_campaign_is_the_other_campaign_with_its_name_and_shelter(
    client: TestClient, engine: Engine, staff: dict[str, TestClient]
) -> None:
    with engine.connect() as connection:
        story = connection.execute(
            text("SELECT story->>'ms' FROM campaigns WHERE slug = 'bella-leg-surgery'")
        ).scalar_one()
    copy = to_review(staff[OTHER], OTHER, story.upper())

    response = moderator_of(client, engine).get("/moderation/queue")

    item = next(c for c in response.json()["campaigns"] if c["id"] == copy)
    assert [d["reason"] for d in item["duplicates"]] == ["story"]
    other = item["duplicates"][0]["campaign"]
    assert other["id"] == "bella-leg-surgery"
    assert other["status"] == "published"
    assert other["shelter"] == {"id": "selangor-stray-care", "name": "Selangor Stray Care"}
    assert other["name"]["en"]


def test_the_check_changes_no_data_and_the_moderator_still_decides(
    client: TestClient, engine: Engine, staff: dict[str, TestClient]
) -> None:
    first = to_review(staff[SHELTER], SHELTER, STORY, PHOTO)
    second = to_review(staff[OTHER], OTHER, STORY, PHOTO)
    moderator = moderator_of(client, engine)
    before = snapshot(engine)

    assert moderator.get("/moderation/queue").status_code == 200

    assert diff(before, snapshot(engine)) == {}
    assert status_of(engine, first) == status_of(engine, second) == "in_review"
    reject = moderator.post(f"/moderation/campaigns/{second}/reject", json={"reason": REASON})
    assert reject.status_code == 204
    assert status_of(engine, first) == "in_review"
    assert status_of(engine, second) == "rejected"


def test_the_api_refuses_a_photo_hash_that_is_not_64_small_hex_letters(
    client: TestClient, engine: Engine, staff: dict[str, TestClient]
) -> None:
    before = snapshot(engine)
    for bad in ("AB" * 32, "ab" * 31, "ab" * 32 + "\n", "zz" * 32, "", 64):
        body = {"locale": "en", "facts": FACTS, "photo_sha256": bad}
        response = staff[SHELTER].post(f"/shelters/{SHELTER}/campaigns", json=body)
        assert response.status_code == 422, bad
    assert diff(before, snapshot(engine)) == {}


def test_the_oldest_other_campaign_comes_first_and_the_story_before_the_photo(
    client: TestClient, engine: Engine, staff: dict[str, TestClient]
) -> None:
    first = to_review(staff[SHELTER], SHELTER, STORY, PHOTO)
    second = to_review(staff[OTHER], OTHER, STORY, PHOTO)
    third = to_review(staff[OTHER], OTHER, STORY.upper())

    found = queue(client, engine)

    assert found[third] == [("story", first), ("story", second)]
    assert found[first] == [("story", second), ("photo", second), ("story", third)]
