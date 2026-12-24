"""B-66 task 1: a campaign goes to the moderator only with its story, the place of its shelter
and one photo. The refusal names each missing part and changes nothing.
"""

from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from jsonschema import Draft202012Validator
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app.db.models import CampaignRevision, Shelter
from tests.api.shelter_campaigns import add_photo, counts, create, member, path, publish, status_of
from tests.api.test_contract import SPEC

SEND = "/shelters/{shelter_id}/campaigns/{campaign_id}/publish"


def assert_a_documented_422(response: Response) -> None:
    content = SPEC["paths"][SEND]["post"]["responses"]["422"]["content"]["application/json"]
    schema = {**content["schema"], "components": SPEC["components"]}
    assert response.status_code == 422, response.text
    Draft202012Validator(schema).validate(response.json())


def no_place(engine: Engine, shelter: str) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(Shelter).where(Shelter.slug == shelter).values(location=None))


def no_story(engine: Engine) -> None:
    """A newest revision without story text: the API never keeps it, so the test writes it."""
    with Session(engine) as session, session.begin():
        revision = session.query(CampaignRevision).one()
        parts = {**revision.content["parts"], "story": ""}
        revision.content = {**revision.content, "parts": parts}


def refusal(engine: Engine, staff: TestClient, campaign: str) -> Any:
    before = counts(engine)
    response = publish(staff, campaign, 1)
    assert counts(engine) == before
    assert status_of(engine, campaign) == "draft"
    assert_a_documented_422(response)
    return response.json()


def test_a_campaign_without_a_photo_is_refused(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]

    assert refusal(engine, staff, campaign) == {
        "detail": "Campaign incomplete",
        "missing": ["photo"],
    }


def test_a_shelter_without_a_place_is_refused(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    add_photo(staff, campaign)
    no_place(engine, "selangor-stray-care")

    assert refusal(engine, staff, campaign)["missing"] == ["place"]


def test_a_campaign_without_a_story_is_refused(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    add_photo(staff, campaign)
    no_story(engine)

    assert refusal(engine, staff, campaign)["missing"] == ["story"]


def test_the_refusal_names_each_missing_part(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    no_place(engine, "selangor-stray-care")
    no_story(engine)

    assert refusal(engine, staff, campaign)["missing"] == ["story", "place", "photo"]


def test_a_complete_campaign_goes_to_the_moderator(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    created = create(staff, locale="ms")
    add_photo(staff, created["id"])

    response = publish(staff, created["id"], 1)

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "in_review"
    assert response.json()["locale"] == "ms"


def test_the_schema_also_gives_an_invalid_body(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]

    assert_a_documented_422(staff.post(path(campaign, end="/publish"), json={}))
