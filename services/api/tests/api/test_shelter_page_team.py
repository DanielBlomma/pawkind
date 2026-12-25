"""B-75 criterion 3: a member adds, changes and removes a team person, with a photo and the
consent flag. The limits are 80 characters for the name and the role, and 300 for the text.
"""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.models import MediaAsset, TeamMember
from tests.api.isolation_photos import files
from tests.api.login import client_of
from tests.api.pages import OTHER, PERSON, SHELTER, add, added, page, set_status, upload
from tests.api.signup import new_shelter

NOT_FOUND = (404, {"detail": "Person not found"})


def count(engine: Engine, model: Any) -> int:
    with Session(engine) as session:
        return session.scalar(select(func.count()).select_from(model)) or 0


# A new card has no translation yet (B-148).
NEW = {"translation": None}


def test_a_member_adds_a_person_at_the_end_of_the_team(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)

    response = add(member, name="  Nur Aisyah  ", text="")

    assert response.status_code == 201
    body = response.json()
    assert body == {**PERSON, "id": body["id"], "text": "", "photo": None, "demo": False} | NEW
    assert member.get(page()).json()["team"][-1] == body


def test_consent_is_false_when_the_body_does_not_give_it(
    client: TestClient, engine: Engine
) -> None:
    member = client_of(client, engine, SHELTER)
    body = {"name": "A", "role": "B", "locale": "en"}

    response = member.post(page(end="/team"), json=body)

    assert (response.status_code, response.json()["consent"]) == (201, False)


@pytest.mark.parametrize(
    "change",
    [
        {"name": "a" * 81},
        {"role": "a" * 81},
        {"text": "a" * 301},
        {"name": "   "},
        {"role": ""},
        {"name": None},
        {"consent": "maybe"},
        {"photo": "/x.jpg"},
    ],
)
def test_a_wrong_person_gives_422_and_changes_nothing(
    client: TestClient, engine: Engine, change: dict[str, object]
) -> None:
    member = client_of(client, engine, SHELTER)
    person = added(member)
    before = count(engine, TeamMember)

    assert member.post(page(end="/team"), json={**PERSON, **change}).status_code == 422
    response = member.put(page(end=f"/team/{person}"), json={**PERSON, **change})
    assert response.status_code == 422
    assert count(engine, TeamMember) == before
    assert member.get(page()).json()["team"][-1]["name"] == PERSON["name"]


def test_the_limits_are_80_80_and_300_characters(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)
    longest = {"name": "n" * 80, "role": "r" * 80, "text": "t" * 300}

    assert add(member, **longest).status_code == 201


def test_a_member_changes_a_person_and_the_consent(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)
    person = added(member, consent=False)
    changed = {"name": "Nur", "role": "Vet nurse", "text": "New text.", "consent": True}
    changed |= {"locale": "en"}

    response = member.put(page(end=f"/team/{person}"), json=changed)

    assert response.status_code == 200
    assert response.json() == {**changed, "id": person, "photo": None, "demo": False} | NEW
    public = client.get(f"/shelter-pages/{SHELTER}").json()["team"]
    assert public[-1] == response.json()
    off = member.put(page(end=f"/team/{person}"), json={**changed, "consent": False})
    assert off.json()["consent"] is False
    assert person not in [p["id"] for p in client.get(f"/shelter-pages/{SHELTER}").json()["team"]]


def test_a_member_removes_a_person_with_its_photos(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)
    person = added(member)
    upload(member, page(end=f"/team/{person}/photo"))
    assert len(files(client)) == 1
    before = (count(engine, TeamMember), count(engine, MediaAsset))

    response = member.delete(page(end=f"/team/{person}"))

    assert (response.status_code, response.content) == (204, b"")
    assert (count(engine, TeamMember), count(engine, MediaAsset)) == (before[0] - 1, before[1] - 1)
    assert files(client) == []
    assert (member.delete(page(end=f"/team/{person}")).status_code) == 404


def test_a_member_removes_a_demo_person(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)
    demo = member.get(page()).json()["team"][0]

    assert demo["demo"] is True
    assert member.delete(page(end=f"/team/{demo['id']}")).status_code == 204
    assert demo["id"] not in [p["id"] for p in member.get(page()).json()["team"]]


def test_a_new_person_photo_replaces_the_photo_of_before(
    client: TestClient, engine: Engine
) -> None:
    member = client_of(client, engine, SHELTER)
    person = added(member)
    first = upload(member, page(end=f"/team/{person}/photo")).json()["photo"]

    response = upload(member, page(end=f"/team/{person}/photo"), "PNG")

    assert response.status_code == 200
    second = response.json()["photo"]
    assert second != first and second.startswith(page(end="/photos/"))
    assert len(files(client)) == 1
    assert member.get(first).status_code == 404
    assert member.get(second).headers["content-type"] == "image/png"
    assert upload(member, page(end=f"/team/{person}/photo"), "GIF").status_code == 415


def test_an_unknown_person_or_a_person_of_another_shelter_gives_404(
    client: TestClient, engine: Engine
) -> None:
    member = client_of(client, engine, SHELTER)
    theirs = added(client_of(client, engine, OTHER), OTHER)

    for person in (theirs, "not-a-uuid", "00000000-0000-0000-0000-000000000000"):
        path = page(end=f"/team/{person}")
        assert (member.put(path, json=PERSON).status_code, member.delete(path).status_code) == (
            404,
            404,
        )
        response = upload(member, path + "/photo")
        assert (response.status_code, response.json()) == NOT_FOUND


def test_only_a_member_of_an_approved_shelter_changes_the_team(
    client: TestClient, engine: Engine
) -> None:
    owner = client_of(client, engine, SHELTER)
    person = added(owner)
    waiting_member, waiting = new_shelter(client)

    assert add(client).status_code == 401
    assert client.delete(page(end=f"/team/{person}")).status_code == 401
    response = add(waiting_member, waiting)
    assert (response.status_code, response.json()) == (403, {"detail": "Waiting for review"})
    set_status(engine, SHELTER, "rejected")
    for response in (
        add(owner),
        owner.put(page(end=f"/team/{person}"), json=PERSON),
        owner.delete(page(end=f"/team/{person}")),
        upload(owner, page(end=f"/team/{person}/photo")),
    ):
        assert (response.status_code, response.json()) == (403, {"detail": "Shelter rejected"})


@pytest.mark.parametrize("field", ["name", "role", "text"])
def test_a_nul_character_in_a_person_gives_422_and_changes_nothing(
    client: TestClient, engine: Engine, field: str
) -> None:
    member = client_of(client, engine, SHELTER)
    person = added(member)
    before = member.get(page()).json()
    bad = {**PERSON, field: "Nur\x00Aisyah"}

    assert member.post(page(end="/team"), json=bad).status_code == 422
    assert member.put(page(end=f"/team/{person}"), json=bad).status_code == 422
    assert member.get(page()).json() == before
