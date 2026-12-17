import uuid
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import CheckConstraint, ForeignKey, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import TenantRecord
from app.db.types import LocalText, Money

CAMPAIGN_STATUSES = ("draft", "in_review", "published")


class Campaign(TenantRecord):
    """A fundraising campaign for one animal. Only the name is required in a draft."""

    __tablename__ = "campaigns"
    __table_args__ = (
        CheckConstraint("status IN ('draft', 'in_review', 'published')", name="status_is_known"),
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
    raised_amount: Mapped[Decimal] = mapped_column(Money, server_default=text("0"))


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
    uri: Mapped[str] = mapped_column(String(2048))
    content_type: Mapped[str] = mapped_column(String(100))


class ProgressUpdate(TenantRecord):
    __tablename__ = "progress_updates"

    campaign_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("campaigns.id"))
    published_on: Mapped[date]
    text: Mapped[dict[str, str]] = mapped_column(LocalText)
