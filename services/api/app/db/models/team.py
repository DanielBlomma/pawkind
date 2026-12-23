from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import TenantRecord


class TeamMember(TenantRecord):
    """A person of the team on the public page of a shelter (B-75).

    The public page shows the person only with consent: the member sets it when the person
    agrees to be shown. The optional photo is a MediaAsset with this team_member_id.
    """

    __tablename__ = "team_members"

    name: Mapped[str] = mapped_column(String(80))
    role: Mapped[str] = mapped_column(String(80))
    text: Mapped[str] = mapped_column(String(300))
    consent: Mapped[bool]
