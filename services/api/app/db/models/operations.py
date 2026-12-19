import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, ForeignKey, Integer, String, UniqueConstraint, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Record, TenantRecord


class WorkflowRun(TenantRecord):
    """One job of the queue in services/workflows, with its durable state (see its README)."""

    __tablename__ = "workflow_runs"
    __table_args__ = (UniqueConstraint("shelter_id", "idempotency_key"),)

    kind: Mapped[str] = mapped_column(String(100))
    state: Mapped[str] = mapped_column(String(50))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    idempotency_key: Mapped[str] = mapped_column(String(200))
    node: Mapped[str | None] = mapped_column(String(100))
    data: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default=text("'{}'::jsonb"))
    attempts: Mapped[int] = mapped_column(Integer, server_default=text("0"))
    max_attempts: Mapped[int] = mapped_column(Integer)
    run_after: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deadline_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # A short error code, never the exception message, so that no secret goes into the table.
    error: Mapped[str | None] = mapped_column(String(200))
    # One entry for each node that ran. Only codes and times, never the data of the job.
    history: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, server_default=text("'[]'::jsonb"))


class AuditEvent(TenantRecord):
    """Who did which action on which record. It has no free text: see DecisionReason."""

    __tablename__ = "audit_events"

    actor_member_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("members.id"))
    actor_moderator_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("moderators.id"))
    action: Mapped[str] = mapped_column(String(100))
    target_type: Mapped[str] = mapped_column(String(100))
    target_id: Mapped[uuid.UUID | None]


class DecisionReason(Record):
    """The reason that the moderator wrote for a decision (B-26), kept with its AuditEvent."""

    __tablename__ = "decision_reasons"

    audit_event_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("audit_events.id"), unique=True)
    reason: Mapped[str] = mapped_column(String(500))
