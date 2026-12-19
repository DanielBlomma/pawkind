"""B-23 checks of the tester: an SVG, an empty file, and a path in the file name."""

import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine

from tests.api.photos import upload
from tests.api.shelter_campaigns import member
from tests.api.test_photo_errors import rows

SVG = b'<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'


def stored(media: Path) -> list[Path]:
    return [p for p in media.rglob("*") if p.is_file()] if media.exists() else []


@pytest.mark.parametrize("data", [SVG, b""], ids=["svg", "empty"])
def test_svg_and_empty_are_refused(
    client: TestClient, engine: Engine, media: Path, data: bytes
) -> None:
    before = rows(engine)
    got = upload(member(client, engine), data, name="p.svg", content_type="image/svg+xml")
    assert (got.status_code, got.json()) == (422, {"detail": "Not a valid image"})
    assert (rows(engine), stored(media)) == (before, [])


def test_a_path_in_the_name_does_not_choose_the_key(
    client: TestClient, engine: Engine, media: Path
) -> None:
    jpeg = io.BytesIO()
    Image.new("RGB", (8, 8), "orange").save(jpeg, format="JPEG")
    got = upload(
        member(client, engine), jpeg.getvalue(), name="../../../x.jpg", content_type="text/plain"
    )
    assert got.status_code == 201, got.text
    [path] = stored(media)
    assert path.relative_to(media).parts[::2] == (
        "shelters",
        "campaigns",
        f"{got.json()['id']}.jpg",
    )
