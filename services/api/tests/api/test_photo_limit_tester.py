"""SR-12 (plan-b117 T3): the tester checks of the maximum of 10 photos for one campaign.

The default constant applies (no monkeypatch). On the code before the limit, the four tests at
the maximum fail, and the test of ten uploads passes, because ten uploads worked before too.
"""

from pathlib import Path
from typing import NoReturn

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.photos import routes
from app.photos.clean import MAX_PHOTO_BYTES
from tests.api.photos import image_bytes, own, upload, uploaded
from tests.api.shelter_campaigns import member
from tests.api.test_rate_limit_photo import stored

TOO_MANY = (409, {"detail": "Too many photos"})


BAD_FILES = {
    "not an image": (b"This is not an image.", 422),
    "too large": (b"\0" * (MAX_PHOTO_BYTES + 1), 413),
    "wrong type": (image_bytes("GIF", mode="P"), 415),
}


def answer(client: TestClient, data: bytes) -> tuple[int, object]:
    response = upload(client, data)
    return response.status_code, response.json()


def fill(staff: TestClient) -> None:
    for _ in range(10):
        uploaded(staff)


def test_ten_uploads_work_and_the_list_shows_ten(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    assert [upload(staff, image_bytes("JPEG")).status_code for _ in range(10)] == [201] * 10
    assert len(staff.get(own()).json()) == 10


def test_at_the_maximum_401_and_403_stay_and_the_owner_gets_409(
    client: TestClient, engine: Engine, media: Path
) -> None:
    staff = member(client, engine)
    fill(staff)
    before = stored(engine, media)

    assert answer(staff, image_bytes("JPEG")) == TOO_MANY
    assert upload(client, image_bytes("JPEG")).status_code == 401
    other = member(client, engine, "island-animal-rescue")
    assert upload(other, image_bytes("JPEG")).status_code == 403
    assert stored(engine, media) == before


@pytest.mark.parametrize("name", BAD_FILES)
def test_at_the_maximum_a_bad_file_gets_409_and_is_not_decoded(
    client: TestClient, engine: Engine, media: Path, monkeypatch: pytest.MonkeyPatch, name: str
) -> None:
    data, error = BAD_FILES[name]
    staff = member(client, engine)
    assert upload(staff, data).status_code == error  # Below the maximum, the API reads the file.
    fill(staff)
    before = stored(engine, media)

    def decoded(*_: object) -> NoReturn:
        raise AssertionError("The API decoded a file at the maximum.")

    monkeypatch.setattr(routes, "cleaned", decoded)
    assert answer(staff, data) == TOO_MANY
    assert stored(engine, media) == before
