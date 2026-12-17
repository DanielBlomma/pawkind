"""The declarative base and the columns that each table has."""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, MetaData, func, text
from sqlalchemy.orm import DeclarativeBase, Mapped, declared_attr, mapped_column

# Fixed constraint names, so that Alembic can drop each constraint in a downgrade.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class Record(Base):
    """A table row with a uuid id, the demo flag and the creation time."""

    __abstract__ = True

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # True for each record that the seed command adds (demo fixtures).
    is_demo: Mapped[bool] = mapped_column(default=False, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class TenantRecord(Record):
    """A record that belongs to one shelter. See app.db.tenancy.TENANT_SCOPED_TABLES."""

    __abstract__ = True

    @declared_attr
    def shelter_id(cls) -> Mapped[uuid.UUID]:
        return mapped_column(ForeignKey("shelters.id"), index=True)
