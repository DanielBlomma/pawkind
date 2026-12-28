import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, UniqueConstraint, func, select
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, column_property, declared_attr, mapped_column

from app.db.base import TenantRecord
from app.db.models.money import DonationSimulation
from app.db.types import LocalText, Money

# Only a moderator decision sets "rejected" (app/moderation/decisions.py, B-26).
CAMPAIGN_STATUSES = ("draft", "in_review", "published", "rejected")
STATUS_CHECK = "status IN ('draft', 'in_review', 'published', 'rejected')"
PHOTO_CHECK = "photo_sha256 ~ '^[0-9a-f]{64}$'"
LOCALE_CHECK = "locale IN ('en', 'ms')"


class Campaign(TenantRecord):
    """A fundraising campaign for one animal. Only the name is required in a draft."""

    __tablename__ = "campaigns"
    __table_args__ = (
        CheckConstraint(STATUS_CHECK, name="status_is_known"),
        CheckConstraint(PHOTO_CHECK, name="photo_sha256_is_hex"),
        CheckConstraint(LOCALE_CHECK, name="locale_is_known"),
    )

    animal_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("animals.id"))
    slug: Mapped[str] = mapped_column(String(100), unique=True)
    status: Mapped[str] = mapped_column(String(20))
    cause: Mapped[str | None] = mapped_column(String(50))
    name: Mapped[dict[str, str]] = mapped_column(LocalText)
    purpose: Mapped[dict[str, str] | None] = mapped_column(LocalText)
    verification: Mapped[dict[str, str] | None] = mapped_column(LocalText)
    story: Mapped[dict[str, str] | None] = mapped_column(LocalText)
    target_amount: Mapped[Decimal | None] = mapped_column(Money)
    # The time when the moderator approved the campaign and it became public (B-73).
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # The SHA-256 of the photo file of step 1, never the photo (#2715). The moderator sees a
    # campaign with the same hash as a possible duplicate (B-33).
    photo_sha256: Mapped[str | None] = mapped_column(String(64), index=True)
    # The language of the story of an editor campaign (B-66): the shelter writes in en or ms, and
    # name, purpose and story keep that text. The text in the other language is a translation
    # (task 2). Null for a seed campaign, which has its text in each language.
    locale: Mapped[str | None] = mapped_column(String(2))

    # The raised amount is always the sum of the simulated donations of the campaign (B-21).
    @declared_attr
    def raised_amount(cls) -> Mapped[Decimal]:
        return column_property(
            select(func.coalesce(func.sum(DonationSimulation.amount), 0))
            .where(DonationSimulation.campaign_id == cls.id)
            .correlate_except(DonationSimulation)
            .scalar_subquery()
        )


class CampaignRevision(TenantRecord):
    """A numbered copy of the campaign content, for the review history."""

    __tablename__ = "campaign_revisions"
    __table_args__ = (
        UniqueConstraint("campaign_id", "number", name="uq_campaign_revisions_campaign_number"),
    )

    campaign_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("campaigns.id"))
    number: Mapped[int]
    content: Mapped[dict[str, Any]] = mapped_column(JSONB)


class Evidence(TenantRecord):
    """A file that proves the need of a campaign, for example a cost estimate of a vet."""

    __tablename__ = "evidence"

    campaign_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("campaigns.id"))
    uri: Mapped[str] = mapped_column(String(2048))  # The file name that the shelter gave.
    content_type: Mapped[str] = mapped_column(String(100))
    # The private file in the storage (B-156), never in an answer. None: the API has no file.
    storage_key: Mapped[str | None] = mapped_column(String(2048))


class ProgressUpdate(TenantRecord):
    __tablename__ = "progress_updates"

    campaign_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("campaigns.id"))
    published_on: Mapped[date]
    text: Mapped[dict[str, str]] = mapped_column(LocalText)
