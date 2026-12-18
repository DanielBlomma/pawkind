"""Record simulated sponsorships one time: an idempotency key (B-31)

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-18

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | Sequence[str] | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "sponsor_preferences",
        sa.Column("idempotency_key", sa.Uuid(), nullable=True),
    )
    op.create_unique_constraint(
        op.f("uq_sponsor_preferences_idempotency_key"),
        "sponsor_preferences",
        ["idempotency_key"],
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("uq_sponsor_preferences_idempotency_key"), "sponsor_preferences", type_="unique"
    )
    op.drop_column("sponsor_preferences", "idempotency_key")
