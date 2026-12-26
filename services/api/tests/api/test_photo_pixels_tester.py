"""B-197 checks of the tester: the limit of each format on the three photo endpoints, and no decode.

Each photo is a real file with all its pixels, in grey, so a decode of it would succeed. A probe on
the image decoder of Pillow shows if the API decodes the photo.
"""

import io
from collections.abc import Callable
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageFile, WebPImagePlugin
from sqlalchemy import Engine

from tests.api.pages import SHELTER, added, page
from tests.api.photos import own
from tests.api.shelter_campaigns import member
from tests.api.test_photo_errors import rows
from tests.api.test_photo_tester import stored

LIMITS = {"JPEG": (6250, 4000), "PNG": (7000, 5000), "WEBP": (4000, 3250)}  # 25, 35 and 13 million.
DETAILS = {"JPEG": "JPEG is 25", "PNG": "PNG is 35", "WEBP": "WebP is 13"}
Upload = Callable[[TestClient, bytes], tuple[int, object]]


def photo(form: str, size: tuple[int, int]) -> bytes:
    """A complete photo with stripes."""
    out = io.BytesIO()
    image = Image.new("L", size, 90)
    image.paste(200, (0, 0, size[0] // 2, size[1]))
    image.save(out, format=form, **({"method": 0} if form == "WEBP" else {}))
    return out.getvalue()


@pytest.fixture
def decoded(monkeypatch: pytest.MonkeyPatch) -> list[tuple[int, int]]:
    """The size of each large image that Pillow decodes. The fixture does not stop the decode."""
    sizes: list[tuple[int, int]] = []

    def watch(cls: type[Image.Image]) -> None:
        load = cls.load

        def loaded(self: Image.Image) -> object:
            if self.width * self.height > 10_000_000:
                sizes.append(self.size)
            return load(self)

        monkeypatch.setattr(cls, "load", loaded)

    watch(ImageFile.ImageFile)
    watch(WebPImagePlugin.WebPImageFile)
    return sizes


def answer(client: TestClient, place: str, data: bytes) -> tuple[int, object]:
    """Upload the photo at the place: a campaign, the shelter page or a person of its team."""
    files = {"file": ("photo", data)}
    if place == "campaign":
        response = client.post(own(), files=files)
    elif place == "shelter page":
        response = client.put(page(SHELTER, "/photo"), files=files)
    else:
        response = client.put(page(SHELTER, f"/team/{added(client)}/photo"), files=files)
    return response.status_code, response.json()


@pytest.mark.parametrize(
    ("place", "saved"), [("campaign", 201), ("shelter page", 200), ("team", 200)]
)
@pytest.mark.parametrize("form", LIMITS)
def test_the_limit_is_exact_and_a_refused_photo_is_not_decoded(
    client: TestClient,
    engine: Engine,
    media: Path,
    decoded: list[tuple[int, int]],
    form: str,
    place: str,
    saved: int,
) -> None:
    width, height = LIMITS[form]
    staff = member(client, engine)

    # One row above the limit: no decode, no file and no record.
    detail = f"Image too large: the maximum for {DETAILS[form]} million pixels"
    before = rows(engine)
    assert answer(staff, place, photo(form, (width, height + 1))) == (413, {"detail": detail})
    assert (decoded, stored(media), rows(engine)) == ([], [], before)

    # At the limit: the probe sees the decode, and the API keeps the size.
    status, body = answer(staff, place, photo(form, (width, height)))
    assert status == saved, body
    assert (width, height) in decoded
    [path] = stored(media)
    assert Image.open(path).size == (width, height)


@pytest.mark.parametrize("progressive", [False, True])
def test_a_phone_jpeg_with_a_rotation_is_saved_upright_in_its_full_size(
    client: TestClient, engine: Engine, media: Path, progressive: bool
) -> None:
    """A phone keeps the photo on its side, with the EXIF rotation 6."""
    out = io.BytesIO()
    exif = Image.Exif()
    exif[0x0112] = 6
    image = Image.new("RGB", (4032, 3024), "orange")
    image.paste("navy", (0, 0, 1000, 3024))  # The left side: the top of the upright photo.
    image.save(out, format="JPEG", exif=exif, progressive=progressive)
    status, body = answer(member(client, engine), "shelter page", out.getvalue())
    assert status == 200, body
    [path] = stored(media)
    saved = Image.open(path)
    assert (saved.format, saved.size) == ("JPEG", (3024, 4032))
    top, bottom = saved.getpixel((1500, 100)), saved.getpixel((1500, 3900))
    assert isinstance(top, tuple) and isinstance(bottom, tuple)
    assert top[2] > top[0] and bottom[0] > bottom[2]
