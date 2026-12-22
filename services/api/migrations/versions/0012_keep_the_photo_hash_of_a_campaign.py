"""The SHA-256 of the photo of a campaign, for the duplicate check (B-33)

Revision ID: 0012
Revises: 0011
Create Date: 2026-12-22

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0012"
down_revision: str | Sequence[str] | None = "0011"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("campaigns", sa.Column("photo_sha256", sa.String(64), nullable=True))
    op.create_check_constraint(
        op.f("ck_campaigns_photo_sha256_is_hex"), "campaigns", "photo_sha256 ~ '^[0-9a-f]{64}$'"
    )
    op.create_index(op.f("ix_campaigns_photo_sha256"), "campaigns", ["photo_sha256"])


def downgrade() -> None:
    op.drop_index(op.f("ix_campaigns_photo_sha256"), table_name="campaigns")
    op.drop_constraint(op.f("ck_campaigns_photo_sha256_is_hex"), "campaigns", type_="check")
    op.drop_column("campaigns", "photo_sha256")
