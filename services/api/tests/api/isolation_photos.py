"""The isolation checks of the photo endpoints (B-23 criterion 3, #2129).

A member of each seed shelter uploads one photo to a campaign of its shelter. Then each member and
the moderator try each shelter, each campaign and each photo. Only the owner member gets through,
also for the demo shelter. A refused change changes no record and no file.
"""

from collections.abc import Callable
from pathlib import Path

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.models import MediaAsset
from app.photos.storage import LocalStorage, get_storage
from tests.api.login import client_of
from tests.api.photos import image_bytes, own, upload, uploaded
from tests.api.test_shelter_donations_tenant import OWNER, SHELTERS

NO_ACCESS = (403, {"detail": "No access to this shelter"})
CAMPAIGN_NOT_FOUND = (404, {"detail": "Campaign not found"})
CAMPAIGNS = {s: next(c for c, o in OWNER.items() if o == s) for s in SHELTERS}
Call = Callable[[TestClient, str, str, str], Response]


def files(client: TestClient) -> list[Path]:
    storage = client.app.dependency_overrides[get_storage]()  # type: ignore[attr-defined]
    assert isinstance(storage, LocalStorage)
    return sorted(p for p in storage.root.rglob("*") if p.is_file())


def rows(engine: Engine) -> int | None:
    with Session(engine) as session:
        return session.scalar(select(func.count()).select_from(MediaAsset))


def photo_check(call: Call, own_status: int) -> Callable[[TestClient, Engine], None]:
    def check(client: TestClient, engine: Engine) -> None:
        members = {s: client_of(client, engine, s) for s in SHELTERS}
        photos = {s: uploaded(members[s], CAMPAIGNS[s], s) for s in SHELTERS}
        members[None] = client_of(client, engine, None)
        before = (rows(engine), files(client))
        for member_of, member in members.items():
            for shelter in SHELTERS:
                for owner, campaign in CAMPAIGNS.items():
                    if member_of == shelter == owner:
                        continue
                    expected = CAMPAIGN_NOT_FOUND if member_of == shelter else NO_ACCESS
                    got = call(member, shelter, campaign, photos[owner])
                    assert (got.status_code, got.json()) == expected, (member_of, shelter, owner)
        assert (rows(engine), files(client)) == before
        for shelter in SHELTERS:
            got = call(members[shelter], shelter, CAMPAIGNS[shelter], photos[shelter])
            assert got.status_code == own_status, got.text

    return check


PHOTO_CHECKS = {
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/photos": photo_check(
        lambda m, s, c, p: m.get(own(c, s)), 200
    ),
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/photos/{photo_id}": photo_check(
        lambda m, s, c, p: m.get(own(c, s, f"/{p}")), 200
    ),
    "POST /shelters/{shelter_id}/campaigns/{campaign_id}/photos": photo_check(
        lambda m, s, c, p: upload(m, image_bytes("PNG"), c, s), 201
    ),
    "DELETE /shelters/{shelter_id}/campaigns/{campaign_id}/photos/{photo_id}": photo_check(
        lambda m, s, c, p: m.delete(own(c, s, f"/{p}")), 204
    ),
}
