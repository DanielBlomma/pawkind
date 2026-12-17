from sqlalchemy import String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Record, TenantRecord


class Shelter(Record):
    """The tenant: an animal shelter or a rescuer."""

    __tablename__ = "shelters"

    slug: Mapped[str] = mapped_column(String(100), unique=True)
    name: Mapped[str] = mapped_column(String(200))
    location: Mapped[str] = mapped_column(String(50))


class Member(TenantRecord):
    """A person who works for a shelter, with one role in that shelter."""

    __tablename__ = "members"
    __table_args__ = (UniqueConstraint("shelter_id", "email", name="uq_members_shelter_email"),)

    email: Mapped[str] = mapped_column(String(320))
    role: Mapped[str] = mapped_column(String(50))
