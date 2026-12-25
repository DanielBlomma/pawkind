"""B-180: a retry of a new campaign after a lost answer (the same key) makes no second draft."""

from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.shelter_campaigns import FACTS, SHELTER, counts, edit, member

URL = f"/shelters/{SHELTER}/campaigns"


def test_the_same_key_gives_the_same_campaign_and_adds_nothing(
    client: TestClient, engine: Engine
) -> None:
    staff = member(client, engine)
    body = {"key": str(uuid4()), "locale": "en", "facts": FACTS}
    first = staff.post(URL, json=body)
    before = counts(engine)

    again = staff.post(URL, json=body)
    assert (first.status_code, again.status_code) == (201, 201)
    assert again.json() == first.json()
    assert counts(engine) == before


def test_the_same_key_gives_the_newest_revision(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    body = {"key": str(uuid4()), "locale": "en", "facts": FACTS}
    edited = edit(staff, staff.post(URL, json=body).json()["id"])
    assert staff.post(URL, json=body).json() == edited.json()


def test_another_key_makes_another_campaign(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    body = {"locale": "en", "facts": FACTS}
    ids = {staff.post(URL, json={**body, "key": str(uuid4())}).json()["id"] for _ in range(2)}
    assert len(ids) == 2


def test_a_key_that_is_not_a_uuid_gets_422(client: TestClient, engine: Engine) -> None:
    body = {"key": "one", "locale": "en", "facts": FACTS}
    assert member(client, engine).post(URL, json=body).status_code == 422
