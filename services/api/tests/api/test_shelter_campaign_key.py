"""B-180: a retry of a new campaign after a lost answer (the same key) makes no second draft."""

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.shelter_campaigns import queries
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


def test_two_requests_at_the_same_time_make_one_campaign(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff = member(client, engine)
    body = {"key": str(uuid4()), "locale": "en", "facts": FACTS}
    campaigns = counts(engine)[0] or 0
    both, made, waits = Barrier(2, timeout=10), queries.made, iter([True, True])

    def made_together(*args: Any) -> Any:
        """Both requests look for the key before one of them makes the campaign."""
        found = made(*args)
        if next(waits, False):
            both.wait()
        return found

    monkeypatch.setattr(queries, "made", made_together)
    with ThreadPoolExecutor(2) as pool:
        answers = list(pool.map(lambda _: staff.post(URL, json=body), range(2)))
    assert [answer.status_code for answer in answers] == [201, 201]
    assert answers[0].json() == answers[1].json()
    assert counts(engine)[0] == campaigns + 1


def test_a_key_of_another_shelter_gives_409(client: TestClient, engine: Engine) -> None:
    body = {"key": str(uuid4()), "locale": "en", "facts": FACTS}
    assert member(client, engine).post(URL, json=body).status_code == 201
    other = member(TestClient(client.app, base_url=str(client.base_url)), engine, "paws-haven-kl")
    before = counts(engine)
    answer = other.post("/shelters/paws-haven-kl/campaigns", json=body)
    assert (answer.status_code, answer.json()) == (409, {"detail": "The key is in use"})
    assert counts(engine) == before
