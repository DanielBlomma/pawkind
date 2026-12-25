"""B-22 criterion 3: the API refuses a publish without the approval of the newest revision, and
each refused change changes nothing.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.shelter_campaigns import (
    FACTS,
    PARTS,
    add_photo,
    counts,
    create,
    edit,
    member,
    path,
    publish,
    set_review_status,
    status_of,
)
from tests.api.signup import new_shelter

NEW = {"locale": "en", "facts": FACTS}


def test_an_old_revision_is_refused(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    edit(staff, campaign)
    before = counts(engine)

    for revision in (1, 3):
        response = publish(staff, campaign, revision)
        assert (response.status_code, response.json()) == (
            409,
            {"detail": "Not the newest revision"},
        )
    assert counts(engine) == before
    assert status_of(engine, campaign) == "draft"


@pytest.mark.parametrize("body", [None, {}, {"revision": None}, {"revision": 0}])
def test_a_publish_without_an_approved_revision_is_refused(
    client: TestClient, engine: Engine, body: object
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    before = counts(engine)

    response = staff.post(path(campaign, end="/publish"), json=body)

    assert response.status_code == 422
    assert counts(engine) == before
    assert status_of(engine, campaign) == "draft"


def test_only_a_draft_can_be_edited_and_published(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    add_photo(staff, campaign)
    assert publish(staff, campaign, 1).status_code == 200
    before = counts(engine)

    edited = edit(staff, campaign)
    again = publish(staff, campaign, 1)

    assert (edited.status_code, edited.json()) == (409, {"detail": "Only a draft can be edited"})
    assert (again.status_code, again.json()) == (409, {"detail": "Only a draft can be published"})
    assert counts(engine) == before
    assert status_of(engine, campaign) == "in_review"


def test_a_shelter_that_waits_for_review_saves_nothing(client: TestClient, engine: Engine) -> None:
    staff, shelter = new_shelter(client)
    before = counts(engine)

    response = staff.post(f"/shelters/{shelter}/campaigns", json=NEW)

    assert (response.status_code, response.json()) == (403, {"detail": "Waiting for review"})
    assert counts(engine) == before
    assert staff.get(f"/shelters/{shelter}/campaigns").json() == []


def test_a_rejected_shelter_cannot_edit_or_publish(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    set_review_status(engine, "selangor-stray-care", "rejected")
    before = counts(engine)

    refused = [
        staff.post("/shelters/selangor-stray-care/campaigns", json=NEW),
        edit(staff, campaign),
        publish(staff, campaign, 1),
    ]

    for response in refused:
        assert (response.status_code, response.json()) == (403, {"detail": "Shelter rejected"})
    assert counts(engine) == before
    assert status_of(engine, campaign) == "draft"


def test_the_text_of_a_part_has_at_most_1000_characters(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    before = counts(engine)

    for story in ("x" * 1001, "   "):
        body = {"parts": {**PARTS, "story": story}}
        response = staff.post(path(campaign, end="/revisions"), json=body)
        assert response.status_code == 422
    assert counts(engine) == before
    ok = {"parts": {**PARTS, "story": f"  {'x' * 1000}  "}}
    saved = staff.post(path(campaign, end="/revisions"), json=ok)
    assert saved.json()["revision"]["parts"]["story"] == "x" * 1000
