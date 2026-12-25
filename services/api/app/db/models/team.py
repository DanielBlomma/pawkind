import uuid
from typing import Any, Literal

from sqlalchemy import CheckConstraint, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import TenantRecord


class TeamMember(TenantRecord):
    """A person of the team on the public page of a shelter (B-75).

    The public page shows the person only with consent: the member sets it when the person
    agrees to be shown. The optional photo is a MediaAsset with this team_member_id.
    """

    __tablename__ = "team_members"
    __table_args__ = (CheckConstraint("locale IN ('en', 'ms')", name="locale_is_known"),)

    name: Mapped[str] = mapped_column(String(80))
    role: Mapped[str] = mapped_column(String(80))
    text: Mapped[str] = mapped_column(String(300))
    consent: Mapped[bool]
    # The language in which the member wrote the role and the text, and their automatic
    # translation {"role", "text"} to the other language (B-148). The name is never translated.
    # The worker writes the translation only for the job of translation_job, the job of the newest
    # change of the role or the text. A card without a good translation has none.
    locale: Mapped[Literal["en", "ms"] | None] = mapped_column(String(2))
    translation: Mapped[dict[str, Any] | None] = mapped_column(JSONB)
    translation_job: Mapped[uuid.UUID | None]
