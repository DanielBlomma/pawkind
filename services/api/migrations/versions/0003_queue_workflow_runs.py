"""Make workflow_runs the durable job queue of services/workflows (B-27)

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-18

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0003"
down_revision: str | Sequence[str] | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TIME = sa.DateTime(timezone=True)


def upgrade() -> None:
    columns = [
        sa.Column("idempotency_key", sa.String(200), nullable=True),
        sa.Column("node", sa.String(100), nullable=True),
        sa.Column(
            "data", postgresql.JSONB(), server_default=sa.text("'{}'::jsonb"), nullable=False
        ),
        sa.Column("attempts", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("max_attempts", sa.Integer(), server_default=sa.text("1"), nullable=False),
        sa.Column("run_after", TIME, server_default=sa.text("now()"), nullable=False),
        sa.Column("locked_until", TIME, nullable=True),
        sa.Column("deadline_at", TIME, server_default=sa.text("now()"), nullable=False),
        sa.Column("error", sa.String(200), nullable=True),
    ]
    for column in columns:
        op.add_column("workflow_runs", column)
    # Rows from before the queue get their own id as the key.
    op.execute("UPDATE workflow_runs SET idempotency_key = id::text")
    op.alter_column("workflow_runs", "idempotency_key", nullable=False)
    # Only the old rows needed these defaults. The queue gives each new job its values.
    op.alter_column("workflow_runs", "max_attempts", server_default=None)
    op.alter_column("workflow_runs", "deadline_at", server_default=None)
    op.create_unique_constraint(
        op.f("uq_workflow_runs_shelter_id"), "workflow_runs", ["shelter_id", "idempotency_key"]
    )


def downgrade() -> None:
    op.drop_constraint(op.f("uq_workflow_runs_shelter_id"), "workflow_runs", type_="unique")
    for name in (
        "error",
        "deadline_at",
        "locked_until",
        "run_after",
        "max_attempts",
        "attempts",
        "data",
        "node",
        "idempotency_key",
    ):
        op.drop_column("workflow_runs", name)
