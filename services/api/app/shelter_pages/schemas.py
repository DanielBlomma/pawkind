"""The models of the shelter page endpoints (B-75). They give the OpenAPI schema."""

from typing import Annotated

from pydantic import StringConstraints

from app.campaigns.schemas import CampaignCard, Locale, Strict
from app.shelter_campaigns.schemas import NoNul

# PostgreSQL text cannot have a NUL character, so NoNul gives 422 and not 500.
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80), NoNul]
Short = Annotated[str, StringConstraints(strip_whitespace=True, max_length=300), NoNul]
About = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000), NoNul]


class ShelterSummary(Strict):
    """One approved shelter in the public list."""

    id: str  # The slug of the shelter.
    name: str
    place: str | None  # The place of Shelter.location. A shelter of a sign-up can have none.
    campaigns: int  # The number of published campaigns, also 0.


class PersonIn(Strict):
    """A person of the team. The page shows the person only with consent."""

    name: Name
    role: Name
    text: Short = ""
    consent: bool = False  # True only when the person agrees to be shown.
    # The page language: the language of a new role or text (B-148), the same rule as B-66.
    locale: Locale


class PersonTranslation(Strict):
    """The automatic translation of the role and the text of a card. The name stays as it is."""

    role: str
    text: str


class PersonOut(Strict):
    id: str
    name: str
    role: str
    text: str
    photo: str | None  # A path: a web file for a demo photo, else a path of the API.
    consent: bool
    demo: bool  # An invented demo person of the seed (#2127).
    locale: Locale | None  # The language of the role and the text. None for an old card.
    translation: PersonTranslation | None  # Only a translation that the check accepted.


class AboutIn(Strict):
    about: About  # An empty text removes the about text.
    locale: Locale  # The page language: the language of a new text (B-148), the same as B-66.


class AboutOut(Strict):
    about: str | None
    about_locale: Locale | None  # The language of the saved text. None without a text.


class PhotoOut(Strict):
    id: str
    content_type: str


class ShelterPage(Strict):
    """The page of one shelter. The public page has only the persons with consent."""

    id: str
    name: str
    place: str | None
    photo: str | None  # A path: a web file for a demo photo, else a path of the API.
    about: str | None
    about_locale: Locale | None  # The language of the about text. None without a text.
    about_translation: str | None  # Only a translation that the check accepted (B-148).
    team: list[PersonOut]  # The creation sequence.
    campaigns: list[CampaignCard]  # The published campaigns, the same as GET /campaigns gives.
