"""B-66 task 1: a member of an approved shelter sets the place of the shelter once and can change
it. The place is one of the states and federal territories in app/places.json.
"""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import Shelter
from tests.api.shelter_campaigns import SHELTER, member, set_review_status
from tests.api.signup import new_shelter

PLACES = json.loads((Path(__file__).parents[2] / "app" / "places.json").read_text())


def place_of(engine: Engine, shelter: str) -> str | None:
    with Session(engine) as session:
        return session.scalar(select(Shelter.location).where(Shelter.slug == shelter))


def test_the_list_has_the_13_states_and_3_federal_territories() -> None:
    assert len(PLACES) == len(set(PLACES)) == 16
    assert {"kuala-lumpur", "labuan", "putrajaya", "sabah", "sarawak"} <= set(PLACES)


def test_a_member_sets_and_changes_the_place(client: TestClient, engine: Engine) -> None:
    staff, slug = new_shelter(client)
    set_review_status(engine, slug, "approved")
    assert staff.get("/auth/me").json()["shelter_place"] is None

    for place in ("kedah", "sabah"):
        response = staff.put(f"/shelters/{slug}/place", json={"place": place})
        assert (response.status_code, response.json()) == (200, {"place": place})
        assert staff.get("/auth/me").json()["shelter_place"] == place
    assert place_of(engine, slug) == "sabah"


@pytest.mark.parametrize("body", [{}, {"place": "stockholm"}, {"place": None}, {"place": "Kedah"}])
def test_an_unknown_place_is_refused(client: TestClient, engine: Engine, body: object) -> None:
    staff = member(client, engine)

    assert staff.put(f"/shelters/{SHELTER}/place", json=body).status_code == 422
    assert place_of(engine, SHELTER) == "selangor"


@pytest.mark.parametrize("status", ["waiting_for_review", "rejected"])
def test_a_shelter_that_is_not_approved_cannot_set_it(
    client: TestClient, engine: Engine, status: str
) -> None:
    staff, slug = new_shelter(client)
    set_review_status(engine, slug, status)

    assert staff.put(f"/shelters/{slug}/place", json={"place": "perak"}).status_code == 403
    assert place_of(engine, slug) is None


def test_only_a_member_of_the_shelter_sets_it(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    body = {"place": "perak"}

    assert client.put(f"/shelters/{SHELTER}/place", json=body).status_code == 401
    assert staff.put("/shelters/paws-haven-kl/place", json=body).status_code == 403
    assert place_of(engine, "paws-haven-kl") == "kuala-lumpur"
