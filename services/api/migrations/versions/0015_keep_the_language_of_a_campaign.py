"""The language of the story of an editor campaign (B-66)

Revision ID: 0015
Revises: 0014
Create Date: 2026-12-23

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0015"
down_revision: str | Sequence[str] | None = "0014"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("campaigns", sa.Column("locale", sa.String(2), nullable=True))
    op.create_check_constraint(
        op.f("ck_campaigns_locale_is_known"), "campaigns", "locale IN ('en', 'ms')"
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_campaigns_locale_is_known"), "campaigns", type_="check")
    op.drop_column("campaigns", "locale")
