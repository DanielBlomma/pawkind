"""The anonymous event log of a browser tab session for the bot model (B-72)

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-20

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0009"
down_revision: str | Sequence[str] | None = "0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "visit_events",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=10), nullable=False),
        sa.Column("campaign", sa.String(length=100), nullable=False),
        sa.Column("amount", sa.Numeric(10, 2), nullable=True),
        sa.Column("ua_class", sa.String(length=10), nullable=False),
        sa.Column("ip_hash", sa.String(length=64), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "kind IN ('donation', 'click', 'share')", name=op.f("ck_visit_events_kind_is_known")
        ),
        sa.CheckConstraint(
            "ua_class IN ('browser', 'automation', 'unknown')",
            name=op.f("ck_visit_events_ua_class_is_known"),
        ),
        sa.CheckConstraint(
            "(kind = 'donation') = (amount IS NOT NULL)",
            name=op.f("ck_visit_events_amount_of_donation"),
        ),
        sa.CheckConstraint("length(ip_hash) = 64", name=op.f("ck_visit_events_ip_hash_is_sha256")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_visit_events")),
    )
    op.create_index(op.f("ix_visit_events_session_id"), "visit_events", ["session_id"])
    op.create_index(op.f("ix_visit_events_created_at"), "visit_events", ["created_at"])


def downgrade() -> None:
    op.drop_index(op.f("ix_visit_events_created_at"), table_name="visit_events")
    op.drop_index(op.f("ix_visit_events_session_id"), table_name="visit_events")
    op.drop_table("visit_events")
