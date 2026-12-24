"""SR-12: one campaign has at most MAX_CAMPAIGN_PHOTOS photos (10).

At the maximum, the upload gets 409 "Too many photos" before the API reads the image, and the
API stores no file and no record. A delete makes space for a new upload again.
"""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine

from app.photos import queries
from tests.api.photos import image_bytes, own, upload, uploaded
from tests.api.shelter_campaigns import create, member
from tests.api.test_rate_limit_photo import stored

NOT_AN_IMAGE = b"This is not an image."


def too_many(response: Response) -> bool:
    return (response.status_code, response.json()) == (409, {"detail": "Too many photos"})


@pytest.fixture
def staff(client: TestClient, engine: Engine) -> TestClient:
    return member(client, engine)


def test_the_maximum_is_10() -> None:
    assert queries.MAX_CAMPAIGN_PHOTOS == 10


def test_the_11th_photo_gets_409_and_stores_nothing(
    staff: TestClient, engine: Engine, media: Path
) -> None:
    assert [upload(staff, image_bytes("JPEG")).status_code for _ in range(10)] == [201] * 10
    before = stored(engine, media)
    assert len(staff.get(own()).json()) == 10

    assert too_many(upload(staff, image_bytes("JPEG")))
    assert stored(engine, media) == before


def test_at_the_maximum_the_api_does_not_decode_the_file(
    staff: TestClient, engine: Engine, media: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(queries, "MAX_CAMPAIGN_PHOTOS", 1)
    assert upload(staff, NOT_AN_IMAGE).status_code == 422  # Below the maximum, the API decodes.
    uploaded(staff)
    before = stored(engine, media)

    assert too_many(upload(staff, NOT_AN_IMAGE))
    assert stored(engine, media) == before


def test_a_delete_makes_space_for_a_new_upload(
    staff: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(queries, "MAX_CAMPAIGN_PHOTOS", 2)
    first = uploaded(staff)
    assert upload(staff, image_bytes("PNG")).status_code == 201
    assert too_many(upload(staff, image_bytes("JPEG")))

    assert staff.delete(own(end=f"/{first}")).status_code == 204
    assert upload(staff, image_bytes("WEBP")).status_code == 201
    assert len(staff.get(own()).json()) == 2


def test_each_campaign_has_its_own_maximum(
    staff: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(queries, "MAX_CAMPAIGN_PHOTOS", 1)
    uploaded(staff)
    assert too_many(upload(staff, image_bytes("JPEG")))

    other = create(staff)["id"]
    assert upload(staff, image_bytes("JPEG"), campaign=other).status_code == 201
