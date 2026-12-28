"""B-94 tester: a camera JPEG with MPF (a hidden second picture) is stored as one plain JPEG.

Each input is generated: a two-colour first picture and a green second picture, with fake EXIF.
"""

import io
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine

from tests.api.isolation_photos import files
from tests.api.login import client_of
from tests.api.pages import SHELTER, added, page
from tests.api.photos import own, upload
from tests.api.shelter_campaigns import member
from tests.api.test_photo_errors import TOO_LARGE, WRONG_TYPE, rows

# An MPF photo has the limit of a JPEG.
TOO_MANY_PIXELS = (413, {"detail": "Image too large: the maximum for JPEG is 25 million pixels"})
RED, BLUE, GREEN = (255, 0, 0), (0, 0, 255), (0, 255, 0)
# EXIF orientation: the upright size and two samples (x, y, colour) well inside each colour area.
UPRIGHT = {
    1: ((40, 20), [(8, 10, RED), (32, 10, BLUE)]),
    3: ((40, 20), [(8, 10, BLUE), (32, 10, RED)]),
    6: ((20, 40), [(10, 8, RED), (10, 32, BLUE)]),
    8: ((20, 40), [(10, 8, BLUE), (10, 32, RED)]),
}


def mpf(orientation: int = 1, first: Image.Image | None = None) -> bytes:
    """A JPEG with MPF: the first picture is red on the left and blue on the right."""
    if first is None:
        first = Image.new("RGB", (40, 20), RED)
        first.paste(BLUE, (20, 0, 40, 20))
    exif = Image.Exif()
    exif[0x010F] = "FakeCamPawKind"
    exif[0x0112] = orientation
    out = io.BytesIO()
    second = Image.new("RGB", (40, 20), GREEN)
    first.save(out, format="MPO", save_all=True, append_images=[second], exif=exif)
    data = out.getvalue()
    opened = Image.open(io.BytesIO(data))
    assert (opened.format, getattr(opened, "n_frames", 1)) == ("MPO", 2)
    return data


def assert_one_plain_jpeg(data: bytes) -> None:
    """One picture: no APP1 (EXIF) or APP2 (MPF) segment, and only the EOI after the scan."""
    assert data[:2] == b"\xff\xd8" and b"MPF\x00" not in data and b"Exif\x00" not in data
    pos, markers = 2, list[int]()
    while markers[-1:] != [0xDA]:
        assert data[pos] == 0xFF
        markers.append(data[pos + 1])
        pos += 2 + int.from_bytes(data[pos + 2 : pos + 4], "big")
    assert not {0xE1, 0xE2} & set(markers), markers
    assert re.findall(rb"\xff([^\x00\xd0-\xd7])", data[pos:]) == [b"\xd9"]
    assert data.endswith(b"\xff\xd9")
    image = Image.open(io.BytesIO(data))
    assert (image.format, getattr(image, "n_frames", 1)) == ("JPEG", 1)


def assert_upright(data: bytes, orientation: int) -> None:
    size, samples = UPRIGHT[orientation]
    image = Image.open(io.BytesIO(data)).convert("RGB")
    assert image.size == size
    for x, y, colour in samples:
        got = image.getpixel((x, y))
        assert isinstance(got, tuple)
        assert all(abs(a - b) < 40 for a, b in zip(got, colour, strict=True)), (x, y, got)


def stored_file(media: Path) -> bytes:
    [path] = [p for p in media.rglob("*") if p.is_file()]
    assert path.suffix == ".jpg"
    return path.read_bytes()


@pytest.mark.parametrize("orientation", sorted(UPRIGHT))
def test_an_mpf_photo_is_one_upright_plain_jpeg(
    client: TestClient, engine: Engine, media: Path, orientation: int
) -> None:
    staff = member(client, engine)
    got = upload(staff, mpf(orientation))
    assert (got.status_code, got.json().get("content_type")) == (201, "image/jpeg"), got.text
    data = stored_file(media)
    assert_one_plain_jpeg(data)
    assert_upright(data, orientation)
    read = staff.get(own(end=f"/{got.json()['id']}"))
    assert (read.status_code, read.headers["content-type"], read.content) == (
        200,
        "image/jpeg",
        data,
    )


def second_broken(data: bytes, how: str) -> bytes:
    end = data.index(b"\xff\xd9") + 2  # The end of the first picture.
    rest = {"garbage": b"\x00garbage" * 50, "cut": data[end : end + 20], "missing": b""}
    return data[:end] + rest[how]


@pytest.mark.parametrize("how", ["garbage", "cut", "missing"])
def test_a_broken_second_picture_keeps_the_first_picture(
    client: TestClient, engine: Engine, media: Path, how: str
) -> None:
    data = second_broken(mpf(6), how)
    assert Image.open(io.BytesIO(data)).format == "MPO"
    got = upload(member(client, engine), data)
    assert (got.status_code, got.json().get("content_type")) == (201, "image/jpeg"), got.text
    assert_one_plain_jpeg(stored_file(media))
    assert_upright(stored_file(media), 6)


def huge(data: bytes) -> bytes:
    """The MPF photo with a first picture of 7000 x 6000 = 42 million pixels in its frame header."""
    sof = data.index(b"\xff\xc0")
    size = (6000).to_bytes(2, "big") + (7000).to_bytes(2, "big")
    return data[: sof + 5] + size + data[sof + 9 :]


@pytest.mark.parametrize(
    ("case", "expected"),
    [("more than 5 MB", TOO_LARGE), ("42 million pixels", TOO_MANY_PIXELS)],
)
def test_an_mpf_photo_has_the_size_and_pixel_limits(
    client: TestClient, engine: Engine, media: Path, case: str, expected: tuple[int, dict[str, str]]
) -> None:
    data = mpf()
    if case == "more than 5 MB":
        data += b"\x00" * (5 * 1024 * 1024 + 1 - len(data))  # One byte above 5 MB.
    else:
        data = huge(data)
        image = Image.open(io.BytesIO(data))
        assert (image.format, image.size) == ("MPO", (7000, 6000))
    staff = member(client, engine)
    before = rows(engine)
    got = upload(staff, data)
    assert (got.status_code, got.json()) == expected
    assert rows(engine) == before and not files(client)


def test_a_gif_with_its_own_name_and_type_is_a_wrong_type(
    client: TestClient, engine: Engine
) -> None:
    gif = io.BytesIO()
    Image.new("P", (32, 24)).save(gif, format="GIF")
    before = rows(engine)
    got = upload(member(client, engine), gif.getvalue(), name="photo.gif", content_type="image/gif")
    assert (got.status_code, got.json()) == WRONG_TYPE
    assert rows(engine) == before and not files(client)


@pytest.mark.parametrize("end", ["/photo", "/team/{person}/photo"])
def test_an_mpf_shelter_page_photo_is_one_upright_plain_jpeg(
    client: TestClient, engine: Engine, end: str
) -> None:
    staff = client_of(client, engine, SHELTER)
    data = {"file": ("IMG_0001.JPG", mpf(6), "image/jpeg")}
    got = staff.put(page(end=end.format(person=added(staff))), files=data)
    assert got.status_code == 200, got.text
    [path] = files(client)
    assert path.suffix == ".jpg"
    assert_one_plain_jpeg(path.read_bytes())
    assert_upright(path.read_bytes(), 6)
