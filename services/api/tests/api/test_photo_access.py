"""B-23 criteria 3 and 4: only the owner shelter reads or changes its photos, and the public
reads only a photo of a published campaign.
"""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app.auth.scope import DEMO_SHELTER
from app.db.models import Campaign
from tests.api.photos import CAMPAIGN, SHELTER, image_bytes, own, upload, uploaded
from tests.api.shelter_campaigns import member

PHOTO_NOT_FOUND = (404, {"detail": "Photo not found"})
LOGIN_REQUIRED = (401, {"detail": "Login required"})
NO_ACCESS = (403, {"detail": "No access to this shelter"})


def set_status(engine: Engine, status: str) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(Campaign).where(Campaign.slug == CAMPAIGN).values(status=status))


def answer(response: object) -> tuple[int, object]:
    return response.status_code, response.json()  # type: ignore[attr-defined]


@pytest.mark.parametrize("status", ["draft", "in_review", "rejected", "published"])
def test_the_public_sees_only_a_published_photo(
    client: TestClient, engine: Engine, status: str
) -> None:
    staff = member(client, engine)
    photo = uploaded(staff)
    set_status(engine, status)
    public = client.get(f"/campaigns/{CAMPAIGN}/photos/{photo}")
    own_read = staff.get(own(end=f"/{photo}"))
    assert own_read.status_code == 200 and own_read.headers["cache-control"] == "private, no-store"
    assert [p["id"] for p in staff.get(own()).json()] == [photo]
    if status == "published":
        assert (public.status_code, public.content) == (200, own_read.content)
        assert public.headers["x-content-type-options"] == "nosniff"
    else:
        assert answer(public) == PHOTO_NOT_FOUND


def test_an_unknown_photo_is_not_found(client: TestClient, engine: Engine) -> None:
    photo = uploaded(member(client, engine))
    for path in [
        f"/campaigns/oyen-sterilisation/photos/{photo}",  # Another published campaign.
        f"/campaigns/{CAMPAIGN}/photos/00000000-0000-4000-8000-000000000000",
        f"/campaigns/{CAMPAIGN}/photos/not-a-uuid",
        f"/campaigns/{CAMPAIGN}%00/photos/{photo}",
    ]:
        assert answer(client.get(path)) == PHOTO_NOT_FOUND, path


def test_without_login_nothing_is_open(client: TestClient, engine: Engine) -> None:
    """Also the demo shelter, which is open for the campaign reads, keeps its photos closed."""
    photo = uploaded(member(client, engine))
    for shelter, campaign in [(SHELTER, CAMPAIGN), (DEMO_SHELTER, "tompok-skin-treatment")]:
        assert answer(client.get(own(campaign, shelter))) == LOGIN_REQUIRED
        assert answer(client.get(own(campaign, shelter, f"/{photo}"))) == LOGIN_REQUIRED
        assert answer(client.delete(own(campaign, shelter, f"/{photo}"))) == LOGIN_REQUIRED
        assert answer(upload(client, image_bytes("JPEG"), campaign, shelter)) == LOGIN_REQUIRED


def test_another_member_cannot_read_the_demo_shelter(client: TestClient, engine: Engine) -> None:
    photo = uploaded(member(client, engine, DEMO_SHELTER), "tompok-skin-treatment", DEMO_SHELTER)
    other = member(client, engine)
    for path in [own("tompok-skin-treatment", DEMO_SHELTER, end) for end in ("", f"/{photo}")]:
        assert answer(other.get(path)) == NO_ACCESS


def test_delete_removes_the_record_and_the_file(
    client: TestClient, engine: Engine, media: Path
) -> None:
    staff = member(client, engine)
    photo = uploaded(staff)
    assert [p.name for p in media.rglob("*.jpg")] == [f"{photo}.jpg"]
    assert staff.delete(own(end=f"/{photo}")).status_code == 204
    assert not list(media.rglob("*.jpg"))
    assert staff.get(own()).json() == []
    assert answer(staff.get(own(end=f"/{photo}"))) == PHOTO_NOT_FOUND
    assert answer(staff.delete(own(end=f"/{photo}"))) == PHOTO_NOT_FOUND
    assert answer(client.get(f"/campaigns/{CAMPAIGN}/photos/{photo}")) == PHOTO_NOT_FOUND
