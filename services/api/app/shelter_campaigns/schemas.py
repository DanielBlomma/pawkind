"""The bodies of the campaign endpoints of a shelter (B-22). They give the OpenAPI schema."""

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    Field,
    PlainSerializer,
    StringConstraints,
)

from app.campaigns.schemas import Locale, Strict


def _no_nul(value: str) -> str:
    # PostgreSQL text cannot have a NUL character.
    if "\x00" in value:
        raise ValueError("NUL is not allowed")
    return value


def _text(min_length: int, max_length: int) -> StringConstraints:
    """A text without the spaces at the ends, with the length after the strip."""
    return StringConstraints(strip_whitespace=True, min_length=min_length, max_length=max_length)


NoNul = AfterValidator(_no_nul)


def _only_true(value: object) -> object:
    # Literal[True] alone also takes 1 and 1.0, because 1 == True in Python.
    if value is not True:
        raise ValueError("The member must approve the update")
    return value


# The same rules as apps/web/lib/newCampaign.ts. The facts are untrusted text (#2135).
# PawKind is for dogs and cats only (#2742). Old records can keep "other", which was a choice
# before B-77, so the stored facts accept it and a new input does not.
NewSpecies = Literal["cat", "dog"]
StoredSpecies = Literal["cat", "dog", "other"]
EVIDENCE_TYPE = r"^(image/[A-Za-z0-9.+-]+|application/pdf)$"
TARGET_MIN = Decimal(50)
TARGET_MAX = Decimal(50_000)
# Decision #2366: 1,000 characters for the story. The editor has the same maximum for each part.
PART_MAX = 1000


class EvidenceIn(Strict):
    """Only the file name and the type. The file comes in its own upload (app/evidence, B-156)."""

    name: Annotated[str, _text(1, 255), NoNul]
    type: str = Field(pattern=EVIDENCE_TYPE, max_length=100)


class StoredFacts(Strict):
    """The source facts of step 2 of a campaign, as a revision keeps them. The age is optional."""

    animal_name: Annotated[str, _text(1, 100), NoNul]
    species: StoredSpecies
    age: Annotated[str, _text(0, 50), NoNul] = ""
    care_need: Annotated[str, _text(1, 300), NoNul]
    # In MYR. A number in JSON, as the other endpoints give an amount.
    target: Annotated[Decimal, PlainSerializer(float, return_type=float)] = Field(
        ge=TARGET_MIN, le=TARGET_MAX, decimal_places=2
    )
    # None in the open read of the demo shelter: only a member sees the name of the file (B-156).
    evidence: EvidenceIn | None = None


class ShareFacts(Strict):
    """The facts of a Share kit (B-139): only the facts of its templates, never the evidence."""

    animal_name: Annotated[str, _text(1, 100), NoNul]
    species: StoredSpecies
    care_need: Annotated[str, _text(1, 300), NoNul]
    target: Annotated[Decimal, PlainSerializer(float, return_type=float)] = Field(
        ge=TARGET_MIN, le=TARGET_MAX, decimal_places=2
    )


class Facts(StoredFacts):
    """The facts of a new campaign: the same rules, but only a cat or a dog, with the evidence."""

    species: NewSpecies
    evidence: EvidenceIn


class Parts(Strict):
    """The text of a draft, in the sequence of the editor."""

    title: Annotated[str, _text(1, PART_MAX), NoNul]
    story: Annotated[str, _text(1, PART_MAX), NoNul]
    need: Annotated[str, _text(1, PART_MAX), NoNul]


class NewCampaignIn(Strict):
    """parts: the text that the member edited in the tab while the shelter waited for review. It
    becomes revision 2 in the same transaction (B-22, the move of a draft after the approval).
    key: the client makes it. A second request with the same key gives the campaign of the first.
    """

    key: UUID | None = None
    locale: Locale
    facts: Facts
    parts: Parts | None = None
    # The SHA-256 (hex) of the photo of step 1. The API keeps only the hash (B-33, #2715).
    photo_sha256: str | None = Field(default=None, pattern=r"^[0-9a-f]{64}$")


class EditIn(Strict):
    parts: Parts


class PublishIn(Strict):
    """The number of the revision that the member approved in the preview."""

    revision: int = Field(ge=1)


Needed = Literal["story", "place", "photo"]


class IncompleteOut(Strict):
    """The refusal of a send: each part that the campaign needs before the review (B-66)."""

    detail: Literal["Campaign incomplete"]
    missing: list[Needed]


class FieldError(BaseModel):
    """One error of a request body that is not valid, as FastAPI gives it."""

    loc: list[str | int]
    msg: str
    type: str


class InvalidOut(BaseModel):
    detail: list[FieldError]


class RevisionOut(Strict):
    number: int
    parts: Parts
    created_at: datetime


class ShelterCampaign(Strict):
    id: str  # The slug of the campaign.
    status: Literal["draft", "in_review", "published", "rejected"]
    created_at: datetime
    locale: Locale
    facts: StoredFacts
    revision: RevisionOut  # The newest revision.


class UpdateIn(Strict):
    """A progress update that the member approved in the preview (B-32). Without approved=true the
    API keeps nothing. The text is plain text as the shelter wrote it, in the language of the page.
    """

    locale: Locale
    text: Annotated[str, _text(1, PART_MAX), NoNul]  # Decision #2366: 1,000 characters.
    approved: Annotated[Literal[True], BeforeValidator(_only_true)]


class ShelterUpdate(Strict):
    date: date
    locale: Locale
    text: str
