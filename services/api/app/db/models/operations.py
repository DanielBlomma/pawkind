import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import TenantRecord


class WorkflowRun(TenantRecord):
    """One run of a background job, with its state."""

    __tablename__ = "workflow_runs"

    kind: Mapped[str] = mapped_column(String(100))
    state: Mapped[str] = mapped_column(String(50))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class AuditEvent(TenantRecord):
    """Who did which action on which record. It has no free text."""

    __tablename__ = "audit_events"

    actor_member_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("members.id"))
    action: Mapped[str] = mapped_column(String(100))
    target_type: Mapped[str] = mapped_column(String(100))
    target_id: Mapped[uuid.UUID | None]
