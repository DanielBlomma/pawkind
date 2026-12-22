"""The simulated payment method of a donation: DuitNow QR or card (B-120)

Revision ID: 0013
Revises: 0012
Create Date: 2026-12-22

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0013"
down_revision: str | Sequence[str] | None = "0012"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "donation_simulations",
        sa.Column("method", sa.String(10), server_default="card", nullable=False),
    )
    op.create_check_constraint(
        op.f("ck_donation_simulations_method_is_known"),
        "donation_simulations",
        "method IN ('duitnow_qr', 'card')",
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("ck_donation_simulations_method_is_known"), "donation_simulations", type_="check"
    )
    op.drop_column("donation_simulations", "method")
