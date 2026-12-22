"""B-23 criterion 1 and 2: a camera JPEG with MPF (a gain map or depth map) is a valid JPEG.

Pillow opens such a JPEG as the format MPO. The API must keep only the first picture, upright,
as a plain JPEG with no EXIF and no MPF.
"""

import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine

from tests.api.photos import fake_exif, upload
from tests.api.shelter_campaigns import member
from tests.api.test_photo_tester import stored

B94_ERROR = '{"detail":"Wrong file type: use JPEG, PNG or WebP"}'


class KnownMpfRefusal(Exception):
    """B-94: the API refuses a camera JPEG with MPF as a wrong file type."""


# Daniel released B-23 without this fix (#2957, #3078). Remove the mark when B-94 is done.
@pytest.mark.xfail(
    strict=True, raises=KnownMpfRefusal, reason="B-94: a camera JPEG with MPF is refused (#2957)"
)
def test_a_camera_jpeg_with_mpf_is_accepted_without_metadata(
    client: TestClient, engine: Engine, media: Path
) -> None:
    exif = fake_exif()
    exif[0x0112] = 6  # Rotate 90: the stored photo is upright.
    mpo = io.BytesIO()
    frames = [Image.new("RGB", (32, 24), c) for c in ("orange", "blue")]
    frames[0].save(mpo, format="MPO", save_all=True, append_images=frames[1:], exif=exif)
    got = upload(member(client, engine), mpo.getvalue())
    if (got.status_code, got.text) == (415, B94_ERROR):
        raise KnownMpfRefusal(got.text)
    assert (got.status_code, got.json().get("content_type")) == (201, "image/jpeg"), got.text
    [path] = stored(media)
    data = path.read_bytes()
    image = Image.open(path)
    assert (image.format, image.size, dict(image.getexif())) == ("JPEG", (24, 32), {})
    red, green, blue = image.convert("RGB").getpixel((12, 16))  # type: ignore[misc]
    assert red > 200 and green > 100 and blue < 50  # The orange first picture, not the blue one.
    assert b"MPF" not in data and b"Exif" not in data and path.suffix == ".jpg"
