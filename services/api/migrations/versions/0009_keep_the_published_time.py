"""Keep the time when a campaign becomes public (B-73)

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-21

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0009"
down_revision: str | Sequence[str] | None = "0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("campaigns", sa.Column("published_at", sa.DateTime(timezone=True)))
    # A campaign that is public now gets its creation time.
    op.execute("UPDATE campaigns SET published_at = created_at WHERE status = 'published'")


def downgrade() -> None:
    op.drop_column("campaigns", "published_at")
