"""The optional donor account (B-119) and the campaigns that a donor follows. See docs/authz.md."""

import uuid

from sqlalchemy import CheckConstraint, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Record


class Donor(Record):
    """A donor with an account: only an email and a password (#2215). It has no shelter."""

    __tablename__ = "donors"
    __table_args__ = (CheckConstraint("email = lower(email)", name="email_lower_case"),)

    email: Mapped[str] = mapped_column(String(320), unique=True)
    password_hash: Mapped[str] = mapped_column(String(200))  # argon2, never the password


class DonorFollow(Record):
    """A donor follows a campaign: "My animals" shows it with its newest progress update."""

    __tablename__ = "donor_follows"
    __table_args__ = (
        UniqueConstraint("donor_id", "campaign_id", name="uq_donor_follows_donor_campaign"),
    )

    donor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("donors.id", ondelete="CASCADE"))
    campaign_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("campaigns.id", ondelete="CASCADE"))
