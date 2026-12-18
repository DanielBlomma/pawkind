"""A report of a campaign by a user (B-26). See docs/authz.md."""

import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import TenantRecord

REPORT_REASONS = ("duplicate", "photo_not_own", "wrong_facts", "other")


class CampaignReport(TenantRecord):
    """A report goes to the review queue. It never changes the campaign (#2135).

    The note is untrusted text: no code reads it to start or authorize an action.
    """

    __tablename__ = "campaign_reports"
    __table_args__ = (
        CheckConstraint(
            "reason IN ('duplicate', 'photo_not_own', 'wrong_facts', 'other')",
            name="reason_is_known",
        ),
    )

    campaign_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("campaigns.id"), index=True)
    reason: Mapped[str] = mapped_column(String(20))
    note: Mapped[str | None] = mapped_column(String(500))
    # The time of the moderator decision that closed the report. None while the report is open.
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
