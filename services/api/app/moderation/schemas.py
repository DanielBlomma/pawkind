"""The bodies of the moderator endpoints and of the report endpoint. They give the OpenAPI schema.

The text fields of the queue are dicts, not LocalText: a campaign in review can be incomplete.
"""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import StringConstraints, field_validator

from app.campaigns.schemas import Cause, Locale, Strict
from app.shelter_campaigns.translations import TranslationOut

ReportReason = Literal["duplicate", "photo_not_own", "wrong_facts", "other"]
Text500 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]


def no_nul(value: str | None) -> str | None:
    # PostgreSQL text cannot have a NUL character.
    if value is not None and "\x00" in value:
        raise ValueError("NUL is not allowed")
    return value


class RejectIn(Strict):
    """A rejection needs a reason: 1 to 500 characters after the spaces at the ends go away."""

    reason: Annotated[Text500, StringConstraints(min_length=1)]

    _no_nul = field_validator("reason")(no_nul)


class ApproveIn(Strict):
    """The type of help of a campaign in review (B-66, choice 1A of Daniel): the moderator selects
    it at the approval. A campaign in review without a type of help needs it, else it is optional.
    """

    cause: Cause


class ReportIn(Strict):
    """A report of a user: one reason of a fixed list and an optional note (#2215)."""

    reason: ReportReason
    note: Text500 | None = None

    _no_nul = field_validator("note")(no_nul)


class ReportOut(Strict):
    reason: ReportReason
    note: str | None  # Untrusted text of a user (#2135). Show it as plain text only.
    created_at: datetime


class EvidenceOut(Strict):
    uri: str  # The file name that the shelter gave, never the storage key.
    content_type: str
    has_file: bool  # GET /moderation/campaigns/{id}/evidence gives the stored file (B-156).
    created_at: datetime


class QueueShelter(Strict):
    """A new shelter that waits for review, with the data of its sign-up."""

    id: str  # The slug of the shelter.
    name: str
    email: str | None  # The first member of the shelter.
    signed_up_at: datetime


class ShelterRef(Strict):
    id: str
    name: str


class AnimalRef(Strict):
    name: str
    species: str


class DuplicateRef(Strict):
    """The other campaign of a possible duplicate. It can have any status and any shelter."""

    id: str  # The slug of the campaign.
    name: dict[str, str]
    status: str
    shelter: ShelterRef


class Duplicate(Strict):
    """A possible duplicate (B-33): the same story, or a photo with the same SHA-256. Only a mark
    for the moderator: it never rejects, hides or blocks the campaign.
    """

    reason: Literal["story", "photo"]
    campaign: DuplicateRef


class QueueCampaign(Strict):
    """A campaign in review, or a published campaign with open reports, and its evidence."""

    id: str  # The slug of the campaign.
    status: str
    # The language of the original text of an editor campaign (B-66), or null for a seed campaign.
    locale: Locale | None
    # The automatic translation to the other language (B-66): null when the campaign has no
    # translation job. name, purpose and story have the translation when the state is ready.
    translation: TranslationOut | None
    name: dict[str, str]
    shelter: ShelterRef
    animal: AnimalRef
    cause: str | None
    target: float | None  # MYR
    purpose: dict[str, str] | None  # The care purpose.
    verification: dict[str, str] | None
    story: dict[str, str] | None
    needs_extra_help: bool  # The adoption-wait model predicts a high wait (B-71).
    evidence: list[EvidenceOut]
    reports: list[ReportOut]  # The open reports, oldest first.
    duplicates: list[Duplicate]  # The oldest other campaign first.


class FlaggedSession(Strict):
    """A session that the bot model flags (B-72). Only for the moderator to look at: the flag
    never blocks, deletes or changes a donation. No IP hash and no user agent class.
    """

    session: str  # The first 8 characters of the random session id.
    first_at: datetime
    last_at: datetime
    events: int
    score: float  # The bot probability of the model, 0 to 1.
    reason: dict[str, str]  # Plain words in en and ms.


class Queue(Strict):
    """The review queue. Each list is oldest first."""

    shelters: list[QueueShelter]
    campaigns: list[QueueCampaign]  # In review.
    reported: list[QueueCampaign]  # Published, with open reports.
    flagged_sessions: list[FlaggedSession]  # Possible bot sessions (B-72).


class HistoryEntry(Strict):
    """One decision of the audit history: who, which action, when, and the reason of a rejection."""

    action: str  # shelter.approve, shelter.reject, campaign.approve or campaign.reject
    moderator: str | None  # The email of the moderator.
    created_at: datetime
    reason: str | None
