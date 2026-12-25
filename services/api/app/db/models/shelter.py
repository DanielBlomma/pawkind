import uuid
from typing import Literal

from sqlalchemy import CheckConstraint, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Record, TenantRecord


class Shelter(Record):
    """The tenant: an animal shelter or a rescuer.

    A shelter of a sign-up waits for review, and it cannot publish before the moderator
    approves it (B-62). A new shelter waits for review when it does not give the status.
    A shelter that the moderator rejects cannot publish (B-26).
    """

    __tablename__ = "shelters"
    __table_args__ = (
        CheckConstraint(
            "review_status IN ('waiting_for_review', 'approved', 'rejected')",
            name="review_status_is_known",
        ),
        CheckConstraint("about_locale IN ('en', 'ms')", name="about_locale_is_known"),
    )

    slug: Mapped[str] = mapped_column(String(100), unique=True)
    name: Mapped[str] = mapped_column(String(200))
    location: Mapped[str | None] = mapped_column(String(50))  # A sign-up gives no location.
    review_status: Mapped[str] = mapped_column(String(30), server_default="waiting_for_review")
    # The about text of the public page (B-75). The photo is a MediaAsset of the shelter with no
    # animal, no campaign and no team member.
    about: Mapped[str | None] = mapped_column(String(1000))
    # The language in which the member wrote the about text, and its automatic translation to the
    # other language (B-148). The worker writes the translation only for the job of about_job, the
    # job of the newest save. A text without a good translation has none.
    about_locale: Mapped[Literal["en", "ms"] | None] = mapped_column(String(2))
    about_translation: Mapped[str | None] = mapped_column(Text)
    about_job: Mapped[uuid.UUID | None]


class Member(TenantRecord):
    """A person who works for a shelter and logs in. The email is lower case and unique."""

    __tablename__ = "members"
    __table_args__ = (CheckConstraint("email = lower(email)", name="email_lower_case"),)

    email: Mapped[str] = mapped_column(String(320), unique=True)
    role: Mapped[str] = mapped_column(String(50))
    password_hash: Mapped[str] = mapped_column(String(200))  # argon2, never the password
