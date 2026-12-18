"""A shelter of a sign-up waits for review, and it has no location (B-62)

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-18

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: str | Sequence[str] | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # The shelters before B-62 are the demo shelters of the seed: they are approved.
    op.add_column(
        "shelters",
        sa.Column("review_status", sa.String(30), server_default="approved", nullable=False),
    )
    # A new shelter waits for review, also when an INSERT does not give the status.
    op.alter_column("shelters", "review_status", server_default="waiting_for_review")
    op.create_check_constraint(
        op.f("ck_shelters_review_status_is_known"),
        "shelters",
        "review_status IN ('waiting_for_review', 'approved')",
    )
    op.alter_column("shelters", "location", existing_type=sa.String(50), nullable=True)


def downgrade() -> None:
    # A shelter of a sign-up has no location. It keeps its rows, with an empty location.
    op.execute("UPDATE shelters SET location = '' WHERE location IS NULL")
    op.alter_column("shelters", "location", existing_type=sa.String(50), nullable=False)
    op.drop_constraint(op.f("ck_shelters_review_status_is_known"), "shelters", type_="check")
    op.drop_column("shelters", "review_status")
