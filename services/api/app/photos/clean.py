"""Check an uploaded photo by its content, and encode it again without metadata (B-23).

The name and the Content-Type of the upload do not matter: Pillow reads the bytes.
The new image has only the pixels, so EXIF, GPS, ICC, XMP and text chunks do not stay.
"""

import io
from typing import BinaryIO

from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_PHOTO_BYTES = 5 * 1024 * 1024
MAX_PHOTO_PIXELS = 40_000_000
# The Pillow format, the content type and the file extension of each permitted type.
FORMATS = {
    "JPEG": ("image/jpeg", "jpg"),
    "PNG": ("image/png", "png"),
    "WEBP": ("image/webp", "webp"),
}
# Pillow opens a camera JPEG with MPF (a gain map or a depth map) as MPO. Its first picture is a
# JPEG, and the API keeps only that picture.
SAME_AS = {"MPO": "JPEG"}

TOO_LARGE = "File too large: the maximum is 5 MB"
TOO_MANY_PIXELS = "Image too large: the maximum is 40 million pixels"
NOT_AN_IMAGE = "Not a valid image"
WRONG_TYPE = "Wrong file type: use JPEG, PNG or WebP"


def read_limited(file: BinaryIO) -> bytes:
    data = file.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(status_code=413, detail=TOO_LARGE)
    return data


def form_of(image: Image.Image) -> str:
    form = image.format or ""
    return SAME_AS.get(form, form)


def header(stream: BinaryIO) -> Image.Image:
    """The image with only its header read: a permitted type and size, but no decoded pixels.

    Each fault gives the error of its cause.
    """
    try:
        image = Image.open(stream)
    except Image.DecompressionBombError:
        raise HTTPException(status_code=413, detail=TOO_MANY_PIXELS) from None
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError):
        raise HTTPException(status_code=422, detail=NOT_AN_IMAGE) from None
    if form_of(image) not in FORMATS:
        raise HTTPException(status_code=415, detail=WRONG_TYPE)
    if image.width * image.height > MAX_PHOTO_PIXELS:
        raise HTTPException(status_code=413, detail=TOO_MANY_PIXELS)
    return image


def opened(data: bytes) -> Image.Image:
    """The decoded image. Each fault gives the error of its cause."""
    image = header(io.BytesIO(data))
    try:
        image.load()
    except (OSError, ValueError, SyntaxError):
        raise HTTPException(status_code=422, detail=NOT_AN_IMAGE) from None
    return image


def cleaned(file: BinaryIO) -> tuple[bytes, str, str]:
    """The photo encoded again with only its pixels: (bytes, content type, extension).

    A photo of MAX_PHOTO_PIXELS needs 160 MB for each copy, thus this keeps as few copies as
    possible in memory (B-166).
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
    bare = Image.new(mode, image.size)
    bare.paste(image)
    del image  # Only one copy stays during the save.
    out = io.BytesIO()
    bare.save(out, format=form)
    content_type, extension = FORMATS[form]
    return out.getvalue(), content_type, extension
