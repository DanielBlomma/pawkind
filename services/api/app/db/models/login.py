"""The moderator account and the login sessions (B-19) and of the donors (B-119). See docs/authz.md."""

import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Record


class Moderator(Record):
    """The moderator: an account with no shelter. The email is lower case and unique."""

    __tablename__ = "moderators"
    __table_args__ = (CheckConstraint("email = lower(email)", name="email_lower_case"),)

    email: Mapped[str] = mapped_column(String(320), unique=True)
    password_hash: Mapped[str] = mapped_column(String(200))  # argon2, never the password


class LoginSession(Record):
    """One login of a member, of the moderator or of a donor. The cookie has the token, never the table."""

    __tablename__ = "login_sessions"
    __table_args__ = (
        CheckConstraint("num_nonnulls(member_id, moderator_id, donor_id) = 1", name="one_account"),
    )

    token_hash: Mapped[str] = mapped_column(String(64), unique=True)  # sha256 hex of the token
    member_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("members.id", ondelete="CASCADE"), index=True
    )
    moderator_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("moderators.id", ondelete="CASCADE"), index=True
    )
    donor_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("donors.id", ondelete="CASCADE"), index=True
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
