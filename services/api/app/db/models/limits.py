"""The request counts of the rate limits (B-33). See docs/abuse-controls.md."""

from datetime import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Record


class RateLimitCount(Record):
    """The count of one client in one limit, until the window ends.

    The bucket is a SHA-256 of the limit name and the client address or the email, never the value.
    """

    __tablename__ = "rate_limit_counts"

    bucket: Mapped[str] = mapped_column(String(64), unique=True)
    hits: Mapped[int]
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
