"""The response models of the public campaign endpoints. They give the OpenAPI schema."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

from app.places import Place

# The same values as apps/web/lib/demoTypes.ts.
Locale = Literal["en", "ms"]
Species = Literal["cat", "dog"]
Location = Place  # One of app/places.json.
Cause = Literal["medical", "food", "sterilisation", "rescue"]


class Strict(BaseModel):
    # additionalProperties is false in the schema, so the contract tests find each extra field.
    model_config = ConfigDict(extra="forbid")


class LocalText(Strict):
    """A text in each demo language."""

    en: str
    ms: str


class ShelterOut(Strict):
    id: str  # The slug of the shelter.
    name: str
    location: Location


class AnimalOut(Strict):
    id: str
    name: str
    species: Species
    image: str  # A mock drawing, not a photo of the animal.


class CampaignCard(Strict):
    """A published campaign with the data of a browse card."""

    id: str  # The slug of the campaign. The web URLs use it.
    name: LocalText
    purpose: LocalText
    cause: Cause
    target: float  # MYR
    raised: float  # MYR
    verified: bool  # The need has a verification source.
    # The adoption-wait model predicts a high wait (B-71). Only a label: it never hides or moves.
    needs_extra_help: bool
    # The time when the campaign became public (B-73). It never changes the sequence of the list.
    published_at: datetime
    animal: AnimalOut
    shelter: ShelterOut
    # The language of the original text of an editor campaign (B-66; the card
    # and the page give the lang of the text), or null for a seed campaign
    # with its text in each language.
    original_locale: Locale | None
    # True when the text in the other language is the automatic translation (#3242). False: the
    # text in the other language is the original text, because the translation failed or waits.
    translated: bool


class UpdateOut(Strict):
    date: date
    text: LocalText
    # The language of the shelter (B-32), or null for an update with a text in each language.
    locale: Locale | None


class CampaignDetail(CampaignCard):
    """A published campaign with its story, verification source and progress updates."""

    verification: LocalText
    story: LocalText
    updates: list[UpdateOut]  # Newest first.


class ErrorOut(Strict):
    detail: str
