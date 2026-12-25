"""The isolation checks of the shelter page endpoints (B-75 criterion 4, #2129).

A member of each seed shelter adds a team person with a photo and uploads a shelter photo. Then
each member and the moderator try each shelter and each person. Only the owner member gets
through, also for the demo shelter. A refused request changes no record and no file.
"""

from collections.abc import Callable
from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import MediaAsset, Shelter, TeamMember
from tests.api.isolation_photos import files
from tests.api.login import client_of
from tests.api.pages import PERSON, add, added, page, upload
from tests.api.test_shelter_donations_tenant import SHELTERS

NO_ACCESS = (403, {"detail": "No access to this shelter"})
NOT_FOUND = {
    "person": (404, {"detail": "Person not found"}),
    "photo": (404, {"detail": "Photo not found"}),
}
# (member, shelter of the path, person id, photo id of the person) -> the response.
Call = Callable[[TestClient, str, str, str], Response]


def state(engine: Engine, client: TestClient) -> tuple[Any, ...]:
    with Session(engine) as session:
        team = {
            tuple(vars(p)[c] for c in ("id", "name", "role", "text", "consent"))
            for p in session.scalars(select(TeamMember))
        }
        media = set(session.scalars(select(MediaAsset.id)))
        about = set(session.execute(select(Shelter.slug, Shelter.about)))
    return team, media, about, files(client)


def setup(
    client: TestClient, engine: Engine
) -> tuple[dict[str | None, TestClient], dict[str, tuple[str, str]]]:
    members: dict[str | None, TestClient] = {s: client_of(client, engine, s) for s in SHELTERS}
    owned = {}
    for shelter in SHELTERS:
        person = added(members[shelter], shelter, consent=False)
        photo = upload(members[shelter], page(shelter, f"/team/{person}/photo")).json()["photo"]
        assert upload(members[shelter], page(shelter, "/photo")).status_code == 200
        owned[shelter] = (person, photo.rsplit("/", 1)[1])
    members[None] = client_of(client, engine, None)
    return members, owned


def page_check(
    call: Call, own_status: int, missing: str | None
) -> Callable[[TestClient, Engine], None]:
    """missing: the 404 of a person or a photo of another shelter in the own path, else None."""

    def check(client: TestClient, engine: Engine) -> None:
        members, owned = setup(client, engine)
        owners = SHELTERS if missing else [None]
        before = state(engine, client)
        for member_of, member in members.items():
            for shelter in SHELTERS:
                for owner in owners:
                    if member_of == shelter and owner in (shelter, None):
                        continue
                    person, photo = owned[owner or shelter]
                    expected = NOT_FOUND[missing] if member_of == shelter and missing else NO_ACCESS
                    got = call(member, shelter, person, photo)
                    assert (got.status_code, got.json()) == expected, (member_of, shelter, owner)
        assert state(engine, client) == before
        for shelter in SHELTERS:
            got = call(members[shelter], shelter, *owned[shelter])
            assert got.status_code == own_status, got.text

    return check


CHANGED_ABOUT = {"about": "Changed", "locale": "en"}
PAGE_CHECKS = {
    "GET /shelters/{shelter_id}/page": page_check(lambda m, s, p, f: m.get(page(s)), 200, None),
    "GET /shelters/{shelter_id}/page/photos/{photo_id}": page_check(
        lambda m, s, p, f: m.get(page(s, f"/photos/{f}")), 200, "photo"
    ),
    "PUT /shelters/{shelter_id}/page/about": page_check(
        lambda m, s, p, f: m.put(page(s, "/about"), json=CHANGED_ABOUT), 200, None
    ),
    "PUT /shelters/{shelter_id}/page/photo": page_check(
        lambda m, s, p, f: upload(m, page(s, "/photo")), 200, None
    ),
    "POST /shelters/{shelter_id}/page/team": page_check(
        lambda m, s, p, f: add(m, s, name="Changed"), 201, None
    ),
    "PUT /shelters/{shelter_id}/page/team/{person_id}": page_check(
        lambda m, s, p, f: m.put(page(s, f"/team/{p}"), json={**PERSON, "name": "Changed"}),
        200,
        "person",
    ),
    "DELETE /shelters/{shelter_id}/page/team/{person_id}": page_check(
        lambda m, s, p, f: m.delete(page(s, f"/team/{p}")), 204, "person"
    ),
    "PUT /shelters/{shelter_id}/page/team/{person_id}/photo": page_check(
        lambda m, s, p, f: upload(m, page(s, f"/team/{p}/photo")), 200, "person"
    ),
}
