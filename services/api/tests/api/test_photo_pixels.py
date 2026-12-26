"""B-197: each photo format has its own limit of pixels, and the API refuses a larger photo before
it decodes the pixels.
"""

import io
import struct
import zlib
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from PIL.PngImagePlugin import PngInfo
from sqlalchemy import Engine

from tests.api.photos import chunk, image_bytes, png_header, upload
from tests.api.shelter_campaigns import member
from tests.api.test_photo_tester import stored

PHONE = (4032, 3024)  # A usual phone photo.


def jpeg_header(width: int, height: int) -> bytes:
    """A small JPEG that says it has width x height pixels."""
    data = image_bytes("JPEG")
    start = data.index(b"\xff\xc0") + 5  # After the marker, the length and the precision.
    return data[:start] + struct.pack(">HH", height, width) + data[start + 4 :]


def webp_header(width: int, height: int) -> bytes:
    """A small WebP without loss that says it has width x height pixels."""
    out = io.BytesIO()
    Image.new("RGB", (32, 24), "orange").save(out, format="WEBP", lossless=True)
    data = out.getvalue()
    start = data.index(b"VP8L") + 9  # After the name, the length and the signature.
    size = struct.pack("<I", (width - 1) | (height - 1) << 14)
    return data[:start] + size + data[start + 4 :]


def bmp_header(width: int, height: int) -> bytes:
    data = image_bytes("BMP")
    return data[:18] + struct.pack("<ii", width, height) + data[26:]


def with_text(png: bytes) -> bytes:
    """The PNG with 2 MB of compressed text before the pixels."""
    text = chunk(b"zTXt", b"Text\0\0" + zlib.compress(b"x" * 1_000_000))
    return png[:33] + text * 2 + png[33:]


# The files have almost no pixel data, thus a decode gives 422 and not 413.
TOO_MANY = {
    "JPEG": (jpeg_header(5000, 5001), "JPEG is 25"),
    "PNG": (png_header(5000, 7001), "PNG is 35"),
    "WebP": (webp_header(5000, 2601), "WebP is 13"),
    "PNG with too much text": (with_text(png_header(5000, 7001)), "PNG is 35"),
    "JPEG that Pillow does not open": (jpeg_header(20000, 20000), "JPEG is 25"),
    "PNG that Pillow does not open": (png_header(20000, 20000), "PNG is 35"),
    "WebP that Pillow does not open": (webp_header(16000, 16000), "WebP is 13"),
}


@pytest.mark.parametrize("case", TOO_MANY)
def test_a_photo_above_the_limit_of_its_format_gets_413_with_the_limit(
    client: TestClient, engine: Engine, media: Path, case: str
) -> None:
    data, limit = TOO_MANY[case]
    expected = {"detail": f"Image too large: the maximum for {limit} million pixels"}
    photo = upload(member(client, engine), data)
    assert (photo.status_code, photo.json()) == (413, expected)
    assert stored(media) == []
    suggestion = client.post("/species/suggestion", files={"file": ("photo", data)})
    assert (suggestion.status_code, suggestion.json()) == (413, expected)


def test_a_wrong_type_with_too_many_pixels_gets_415(client: TestClient, engine: Engine) -> None:
    assert upload(member(client, engine), bmp_header(20000, 20000)).status_code == 415


@pytest.mark.parametrize("form", ["JPEG", "PNG", "WEBP"])
def test_a_phone_photo_keeps_its_size(
    client: TestClient, engine: Engine, media: Path, form: str
) -> None:
    response = upload(member(client, engine), image_bytes(form, PHONE))
    assert response.status_code == 201, response.text
    [path] = stored(media)
    assert Image.open(path).size == PHONE


@pytest.mark.parametrize(
    ("size", "saved"), [(PHONE, (3265, 2449)), ((3200, 2500), (3200, 2500)), ((9, 7), (9, 7))]
)
def test_only_a_large_webp_with_transparency_becomes_smaller(
    client: TestClient,
    engine: Engine,
    media: Path,
    size: tuple[int, int],
    saved: tuple[int, int],
) -> None:
    """At most 8 million pixels, with the same shape and the same transparency."""
    image = Image.new("RGBA", size, (255, 165, 0, 255))
    image.paste((255, 165, 0, 0), (0, 0, size[0] // 2, size[1]))  # The left half is transparent.
    out = io.BytesIO()
    image.save(out, format="WEBP", method=0)
    response = upload(member(client, engine), out.getvalue())
    assert response.status_code == 201, response.text
    [path] = stored(media)
    photo = Image.open(path)
    assert (photo.format, photo.mode, photo.size) == ("WEBP", "RGBA", saved)
    alpha = photo.getchannel("A")
    assert alpha.getpixel((0, 0)) == 0
    assert alpha.getpixel((saved[0] - 1, saved[1] - 1)) == 255


@pytest.mark.parametrize("after_pixels", [False, True])
def test_a_png_with_too_much_text_is_refused(
    client: TestClient, engine: Engine, media: Path, after_pixels: bool
) -> None:
    """Compressed text in a small file must not use the memory of the API."""
    text = PngInfo()
    for number in range(3):
        compressed = zlib.compress(b"x" * 600_000)
        text.add(b"zTXt", b"Text%d\0\0" % number + compressed, after_idat=after_pixels)
    out = io.BytesIO()
    Image.new("RGB", (32, 24), "orange").save(out, format="PNG", pnginfo=text)
    response = upload(member(client, engine), out.getvalue())
    assert (response.status_code, response.json()) == (422, {"detail": "Not a valid image"})
    assert stored(media) == []
