"""B-23 criterion 1: a file that is not a valid image, of a wrong type or too large is refused."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.models import MediaAsset
from app.photos.clean import MAX_PHOTO_BYTES
from tests.api.photos import broken_exif_png, image_bytes, png_header, upload
from tests.api.shelter_campaigns import member

TOO_LARGE = (413, {"detail": "File too large: the maximum is 5 MB"})
TOO_MANY_PIXELS = (413, {"detail": "Image too large: the maximum for PNG is 35 million pixels"})
NOT_AN_IMAGE = (422, {"detail": "Not a valid image"})
WRONG_TYPE = (415, {"detail": "Wrong file type: use JPEG, PNG or WebP"})

BAD_FILES = {
    "text with a jpg name": (b"This is not a photo.", NOT_AN_IMAGE),
    "a cut JPEG": (image_bytes("JPEG")[:200], NOT_AN_IMAGE),
    "a PNG with broken EXIF": (broken_exif_png(), NOT_AN_IMAGE),
    "a JPEG start only": (b"\xff\xd8\xff\xe0" + b"\x00" * 64, NOT_AN_IMAGE),
    "a GIF": (image_bytes("GIF", mode="P"), WRONG_TYPE),
    "a BMP": (image_bytes("BMP"), WRONG_TYPE),
    "a TIFF": (image_bytes("TIFF"), WRONG_TYPE),
    "more than 5 MB": (image_bytes("PNG") + b"\x00" * MAX_PHOTO_BYTES, TOO_LARGE),
    "49 million pixels": (png_header(7000, 7000), TOO_MANY_PIXELS),
    "a decompression bomb": (png_header(20000, 20000), TOO_MANY_PIXELS),
}


def rows(engine: Engine) -> int | None:
    with Session(engine) as session:
        return session.scalar(select(func.count()).select_from(MediaAsset))


@pytest.mark.parametrize("case", sorted(BAD_FILES))
def test_a_bad_file_is_refused_with_its_cause(
    client: TestClient, engine: Engine, media: Path, case: str
) -> None:
    data, expected = BAD_FILES[case]
    before = rows(engine)
    response = upload(member(client, engine), data)
    assert (response.status_code, response.json()) == expected
    assert rows(engine) == before
    assert not media.exists() or not any(p.is_file() for p in media.rglob("*"))


def test_the_limit_is_5_mb(client: TestClient, engine: Engine) -> None:
    assert MAX_PHOTO_BYTES == 5 * 1024 * 1024
    photo = image_bytes("PNG")
    at_the_limit = photo + b"\x00" * (MAX_PHOTO_BYTES - len(photo))
    assert upload(member(client, engine), at_the_limit).status_code == 201
