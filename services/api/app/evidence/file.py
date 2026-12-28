"""Check an uploaded evidence file by its content, and give it back safely (B-156)."""

import io
from typing import BinaryIO

from fastapi import HTTPException, Response
from pypdf import PdfReader

from app.photos.clean import FORMATS, cleaned, read_limited

PDF = "application/pdf"
EXTENSIONS = {**dict(FORMATS.values()), PDF: "pdf"}
NOT_A_PDF = "Not a valid PDF, or it needs a password"
# The browser saves the file and never opens it as a page of the app, and no cache keeps it.
SAFE_HEADERS = {
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "X-Content-Type-Options": "nosniff",
}


def checked(file: BinaryIO) -> tuple[bytes, str]:
    """The bytes to store and their content type. The name and the Content-Type do not matter.

    A PDF stays as it is. An image gets the check and the new encoding of a photo (B-23).
    """
    data = read_limited(file)
    if not data.startswith(b"%PDF-"):
        image, content_type, _ = cleaned(io.BytesIO(data))
        return image, content_type
    try:
        PdfReader(io.BytesIO(data)).pages[0]
    except Exception:  # A broken PDF can raise many types of errors, not only PdfReadError.
        raise HTTPException(status_code=422, detail=NOT_A_PDF) from None
    return data, PDF


def answer(data: bytes, content_type: str) -> Response:
    """The file as a download with a fixed name, never the name that the user gave."""
    name = f"evidence.{EXTENSIONS[content_type]}"
    headers = {**SAFE_HEADERS, "Content-Disposition": f'attachment; filename="{name}"'}
    return Response(content=data, media_type=content_type, headers=headers)
