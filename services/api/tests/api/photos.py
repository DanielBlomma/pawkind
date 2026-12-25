"""Helpers of the photo tests (B-23): generated images with fake metadata, and the API calls.

No real photo: each image is generated, and its EXIF and text are fake.
"""

import io
import struct
import zlib

from fastapi.testclient import TestClient
from httpx2 import Response
from PIL import Image
from PIL.PngImagePlugin import PngInfo

SHELTER = "selangor-stray-care"
CAMPAIGN = "bella-leg-surgery"  # A published seed campaign of SHELTER.
FAKE = b"FakeCamPawKind"


def fake_exif() -> Image.Exif:
    exif = Image.Exif()
    exif[0x010F] = FAKE.decode()  # Make
    exif[0x0131] = "FakeEditorPawKind"  # Software
    exif.get_ifd(0x8825).update({1: "N", 2: (3.0, 8.0, 1.0), 3: "E", 4: (101.0, 41.0, 2.0)})
    return exif


def image_bytes(form: str, size: tuple[int, int] = (32, 24), mode: str = "RGB") -> bytes:
    """A generated image of the format, with fake EXIF (and a fake text chunk in a PNG)."""
    out = io.BytesIO()
    image = Image.new(mode, size, "orange")
    extra = {}
    if form == "PNG":
        text = PngInfo()
        text.add_text("Comment", FAKE.decode())
        extra["pnginfo"] = text
    image.save(out, format=form, exif=fake_exif(), **extra)
    return out.getvalue()


def mpo_bytes(exif: Image.Exif) -> bytes:
    """A camera JPEG with MPF: an orange first picture and a blue second picture (a gain map)."""
    out = io.BytesIO()
    frames = [Image.new("RGB", (32, 24), c) for c in ("orange", "blue")]
    frames[0].save(out, format="MPO", save_all=True, append_images=frames[1:], exif=exif)
    return out.getvalue()


def broken_exif_png() -> bytes:
    """A PNG with EXIF text that is not hexadecimal: Pillow cannot read its EXIF."""
    out = io.BytesIO()
    text = PngInfo()
    text.add_text("Raw profile type exif", "\nexif\n      4\nnot hexadecimal\n")
    Image.new("RGB", (4, 4), "orange").save(out, format="PNG", pnginfo=text)
    return out.getvalue()


def chunk(kind: bytes, data: bytes) -> bytes:
    body = kind + data
    return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body))


def png_header(width: int, height: int) -> bytes:
    """A small PNG file that says it has width x height pixels, with no real pixel data."""
    size = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    pixels = zlib.compress(b"")
    return (
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", size) + chunk(b"IDAT", pixels) + chunk(b"IEND", b"")
    )


def own(campaign: str = CAMPAIGN, shelter: str = SHELTER, end: str = "") -> str:
    return f"/shelters/{shelter}/campaigns/{campaign}/photos{end}"


def upload(
    client: TestClient,
    data: bytes,
    campaign: str = CAMPAIGN,
    shelter: str = SHELTER,
    name: str = "photo.jpg",
    content_type: str = "image/jpeg",
) -> Response:
    return client.post(own(campaign, shelter), files={"file": (name, data, content_type)})


def uploaded(client: TestClient, campaign: str = CAMPAIGN, shelter: str = SHELTER) -> str:
    """Upload a JPEG and give the id of the photo."""
    response = upload(client, image_bytes("JPEG"), campaign, shelter)
    assert response.status_code == 201, response.text
    return str(response.json()["id"])
