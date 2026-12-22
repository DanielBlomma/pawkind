"""The anonymous event log of a browser tab session (B-72). See docs/event-log.md."""

import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Record
from app.db.types import Money


class VisitEvent(Record):
    """One donation, click or share of a session. No name, no account, no clear IP address and
    no full user agent. python -m app.events.purge deletes the events after 30 days.
    """

    __tablename__ = "visit_events"
    __table_args__ = (
        CheckConstraint("kind IN ('donation', 'click', 'share')", name="kind_is_known"),
        CheckConstraint(
            "ua_class IN ('browser', 'automation', 'unknown')", name="ua_class_is_known"
        ),
        CheckConstraint("(kind = 'donation') = (amount IS NOT NULL)", name="amount_of_donation"),
        CheckConstraint("length(ip_hash) = 64", name="ip_hash_is_sha256"),
    )

    # A random id of the browser tab, with no link to a person, an account or a device.
    session_id: Mapped[uuid.UUID] = mapped_column(index=True)
    kind: Mapped[str] = mapped_column(String(10))
    # The slug of the campaign, with no foreign key: a click can name any campaign.
    campaign: Mapped[str] = mapped_column(String(100))
    amount: Mapped[Decimal | None] = mapped_column(Money)
    ua_class: Mapped[str] = mapped_column(String(10))
    # HMAC-SHA256 of the IP address with the salt EVENT_IP_SALT. Null when no salt is set.
    ip_hash: Mapped[str | None] = mapped_column(String(64))
    # The Record column, with an index for the purge.
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
