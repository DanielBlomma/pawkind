"""The storage key of the evidence file of a campaign (B-156)

Revision ID: 0018
Revises: 0017
Create Date: 2026-12-28

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0018"
down_revision: str | Sequence[str] | None = "0017"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("evidence", sa.Column("storage_key", sa.String(2048), nullable=True))


def downgrade() -> None:
    op.drop_column("evidence", "storage_key")
