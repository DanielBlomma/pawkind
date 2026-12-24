"""POST /species/suggestion: cat or dog for one photo of the new campaign form (B-144).

No login, because the demo shelter has none. The API keeps no photo and writes no row; only the
rate limit (B-33) counts the request.
"""

import io
from typing import Any, Literal

from fastapi import APIRouter, Request, UploadFile
from pydantic import BaseModel

from app import rate_limit, species
from app.campaigns.schemas import ErrorOut
from app.donations.routes import SessionDep
from app.photos.clean import header, read_limited

router = APIRouter(prefix="/species", tags=["species"])
# Below this confidence the form selects nothing, because a wrong type is worse than no type.
MIN_CONFIDENCE = 0.90
# The last chunk of each PNG file: length 0, the type IEND and its CRC.
PNG_END = b"\x00\x00\x00\x00IEND\xaeB`\x82"


class SuggestionOut(BaseModel):
    species: Literal["cat", "dog"]
    confidence: float


class SuggestionAnswer(BaseModel):
    suggestion: SuggestionOut | None


class PhotoInvalidOut(BaseModel):
    detail: str | list[dict[str, Any]]


def broken_png(data: bytes) -> bool:
    """True for a PNG with a bad chunk, or when its first IEND is not the end: Pillow can decode a
    cut PNG, and it stops at the first IEND.

    header() first gives 413, 415 or 422 for a file of the wrong size or type.
    """
    stream = io.BytesIO(data)
    image = header(stream)
    if image.format != "PNG":
        return False
    try:
        image.verify()  # It stops after the type of the first IEND, before its 4 CRC bytes.
    except (OSError, ValueError, SyntaxError):
        return True
    return stream.tell() + 4 != len(data) or not data.endswith(PNG_END)


@router.post(
    "/suggestion",
    responses={
        413: {"model": ErrorOut, "description": "More than 5 MB or 40 million pixels."},
        415: {"model": ErrorOut, "description": "Not JPEG, PNG or WebP."},
        422: {
            "model": PhotoInvalidOut,
            "description": "Not an image (a text detail), or no file (a list of request errors).",
        },
        429: {"model": ErrorOut, "description": "Too many requests (B-33). See Retry-After."},
    },
)
def suggest_species(file: UploadFile, session: SessionDep, request: Request) -> SuggestionAnswer:
    """Cat or dog for a JPEG, PNG or WebP photo (multipart field file), or no suggestion.

    No suggestion when the model is missing or fails, when the photo data is broken, or when the
    confidence is below MIN_CONFIDENCE. The rate limit counts before the API reads the photo.
    """
    rate_limit.check(session, request, "species_suggestion")
    data = read_limited(file.file)
    if broken_png(data):
        return SuggestionAnswer(suggestion=None)
    found = species.suggest(data)
    if found is None or found.confidence < MIN_CONFIDENCE:
        return SuggestionAnswer(suggestion=None)
    return SuggestionAnswer(suggestion=SuggestionOut(**vars(found)))
