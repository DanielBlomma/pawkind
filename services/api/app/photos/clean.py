"""Check an uploaded photo by its content, and encode it again without metadata (B-23).

The name and the Content-Type of the upload do not matter: Pillow reads the bytes.
The new image has only the pixels, so EXIF, GPS, ICC, XMP and text chunks do not stay.
"""

import io
import math
import struct
import threading
import zlib
from typing import BinaryIO

from fastapi import HTTPException
from PIL import Image, ImageOps, PngImagePlugin, UnidentifiedImageError

MAX_PHOTO_BYTES = 5 * 1024 * 1024
# The largest photo of each Pillow format, in million pixels (B-197). At its peak, a JPEG with
# progressive or separate scans needs up to 12 bytes for each pixel, a PNG 8 and a WebP 16.
# docs/deploy.md, step 12g, has the measured memory of the API.
MAX_MEGAPIXELS = {"JPEG": 25, "PNG": 35, "WEBP": 13}
# The encoder of a WebP with transparency needs up to 29 bytes for each pixel. Thus the API makes a
# larger one smaller before it saves it.
MAX_SAVED_ALPHA_WEBP_PIXELS = 8_000_000
# The Pillow format, the content type and the file extension of each permitted type.
FORMATS = {
    "JPEG": ("image/jpeg", "jpg"),
    "PNG": ("image/png", "png"),
    "WEBP": ("image/webp", "webp"),
}
# Pillow opens a camera JPEG with MPF (a gain map or a depth map) as MPO. Its first picture is a
# JPEG, and the API keeps only that picture.
SAME_AS = {"MPO": "JPEG"}
# The first bytes of a JPEG and a WebP, for a photo that is too large for Pillow to open. For a PNG,
# the API reads the size itself (png_pixels).
SIGNATURES = {b"\xff\xd8\xff": "JPEG", b"RIFF": "WEBP"}
# The start of each PNG file: the signature, and the length and the type of the first chunk.
PNG_START = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"
# A small PNG can have compressed text of 64 MB, which the new image does not keep (B-197).
PngImagePlugin.MAX_TEXT_MEMORY = 1024 * 1024
# The API cleans one uploaded photo at a time, because two large photos need more memory than Cloud
# Run gives (B-205). Each route takes this lock before it locks a database row, so an upload that
# waits holds no database connection. It releases the lock before it saves the photo.
ONE_UPLOAD = threading.Lock()

TOO_LARGE = "File too large: the maximum is 5 MB"
# The shelter page editor compares the start of this text (apps/web/lib/shelterPage/store.ts).
TOO_MANY_PIXELS = "Image too large: the maximum for {name} is {limit} million pixels"
NOT_AN_IMAGE = "Not a valid image"
WRONG_TYPE = "Wrong file type: use JPEG, PNG or WebP"
# The description of the 413 answer of each photo endpoint.
TOO_LARGE_ANSWER = (
    "More than 5 MB, or more million pixels than the limit of the format: "
    f"JPEG {MAX_MEGAPIXELS['JPEG']}, PNG {MAX_MEGAPIXELS['PNG']}, WebP {MAX_MEGAPIXELS['WEBP']}."
)


def read_limited(file: BinaryIO) -> bytes:
    data = file.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(status_code=413, detail=TOO_LARGE)
    return data


def form_of(image: Image.Image) -> str:
    form = image.format or ""
    return SAME_AS.get(form, form)


def too_many_pixels(form: str) -> HTTPException:
    name = "WebP" if form == "WEBP" else form
    detail = TOO_MANY_PIXELS.format(name=name, limit=MAX_MEGAPIXELS[form])
    return HTTPException(status_code=413, detail=detail)


def bomb_error(stream: BinaryIO) -> HTTPException:
    """The error of a photo that has so many pixels that Pillow does not open it."""
    stream.seek(0)
    start = stream.read(4)
    form = next((form for sign, form in SIGNATURES.items() if start.startswith(sign)), None)
    return too_many_pixels(form) if form else HTTPException(status_code=415, detail=WRONG_TYPE)


def png_pixels(stream: BinaryIO) -> int:
    """The number of pixels in the header of a PNG, or 0 for a different or broken file."""
    start = stream.read(33)
    stream.seek(0)
    if not start.startswith(PNG_START) or len(start) < 33:
        return 0
    width, height, checksum = struct.unpack(">II5xI", start[16:])
    return width * height if zlib.crc32(start[12:29]) == checksum else 0


def header(stream: BinaryIO) -> Image.Image:
    """The image with only its header read: a permitted type and size, but no decoded pixels.

    Each fault gives the error of its cause. Pillow reads the text of a PNG when it opens the file,
    and too much text gives 422. Thus the limit of pixels of a PNG comes first.
    """
    if png_pixels(stream) > MAX_MEGAPIXELS["PNG"] * 1_000_000:
        raise too_many_pixels("PNG")
    try:
        image = Image.open(stream)
    except Image.DecompressionBombError:
        raise bomb_error(stream) from None
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError):
        raise HTTPException(status_code=422, detail=NOT_AN_IMAGE) from None
    form = form_of(image)
    if form not in FORMATS:
        raise HTTPException(status_code=415, detail=WRONG_TYPE)
    if image.width * image.height > MAX_MEGAPIXELS[form] * 1_000_000:
        raise too_many_pixels(form)
    return image


def opened(data: bytes) -> Image.Image:
    """The decoded image. Each fault gives the error of its cause."""
    image = header(io.BytesIO(data))
    try:
        image.load()
    except (OSError, ValueError, SyntaxError):
        raise HTTPException(status_code=422, detail=NOT_AN_IMAGE) from None
    return image


def smaller(image: Image.Image, max_pixels: int) -> Image.Image:
    """The image with the same shape and at most max_pixels pixels."""
    scale = math.sqrt(max_pixels / (image.width * image.height))
    if scale >= 1:
        return image
    return image.resize((max(1, int(image.width * scale)), max(1, int(image.height * scale))))


def cleaned(file: BinaryIO) -> tuple[bytes, str, str]:
    """The photo encoded again with only its pixels: (bytes, content type, extension).

    A photo of 35 million pixels needs 140 MB for each copy, thus this keeps as few copies as
    possible in memory (B-166). The caller holds ONE_UPLOAD.
    """
    image = opened(read_limited(file))
    form = form_of(image)
    try:
        ImageOps.exif_transpose(image, in_place=True)
    except (OSError, ValueError, SyntaxError):  # Broken EXIF metadata.
        raise HTTPException(status_code=422, detail=NOT_AN_IMAGE) from None
    alpha = form != "JPEG" and (image.has_transparency_data or "A" in image.mode)
    mode = "RGBA" if alpha else "RGB"
    if image.mode != mode:
        image = image.convert(mode)
    alpha_webp = alpha and form == "WEBP"
    if alpha_webp:
        image = smaller(image, MAX_SAVED_ALPHA_WEBP_PIXELS)
    bare = Image.new(mode, image.size)
    bare.paste(image)
    del image  # Only one copy stays during the save.
    out = io.BytesIO()
    # Method 0 needs the least memory for transparency. JPEG and PNG have no method.
    bare.save(out, format=form, method=0 if alpha_webp else 4)
    content_type, extension = FORMATS[form]
    return out.getvalue(), content_type, extension
