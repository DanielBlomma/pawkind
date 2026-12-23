from sqlalchemy import CheckConstraint, String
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
    )

    slug: Mapped[str] = mapped_column(String(100), unique=True)
    name: Mapped[str] = mapped_column(String(200))
    location: Mapped[str | None] = mapped_column(String(50))  # A sign-up gives no location.
    review_status: Mapped[str] = mapped_column(String(30), server_default="waiting_for_review")
    # The about text of the public page (B-75). The photo is a MediaAsset of the shelter with no
    # animal, no campaign and no team member.
    about: Mapped[str | None] = mapped_column(String(1000))


class Member(TenantRecord):
    """A person who works for a shelter and logs in. The email is lower case and unique."""

    __tablename__ = "members"
    __table_args__ = (CheckConstraint("email = lower(email)", name="email_lower_case"),)

    email: Mapped[str] = mapped_column(String(320), unique=True)
    role: Mapped[str] = mapped_column(String(50))
    password_hash: Mapped[str] = mapped_column(String(200))  # argon2, never the password
