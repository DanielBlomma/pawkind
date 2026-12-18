"""Record simulated donations: an idempotency key, and the raised amount is the sum (B-21)

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-18

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | Sequence[str] | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "donation_simulations",
        sa.Column("idempotency_key", sa.Uuid(), nullable=True),
    )
    op.create_unique_constraint(
        op.f("uq_donation_simulations_idempotency_key"),
        "donation_simulations",
        ["idempotency_key"],
    )
    # The raised amount is now the sum of the donation records (Campaign.raised_amount).
    op.drop_column("campaigns", "raised_amount")


def downgrade() -> None:
    op.add_column(
        "campaigns",
        sa.Column(
            "raised_amount",
            sa.Numeric(precision=10, scale=2),
            server_default=sa.text("0"),
            nullable=False,
        ),
    )
    op.execute(
        "UPDATE campaigns SET raised_amount = COALESCE("
        "(SELECT SUM(amount) FROM donation_simulations d WHERE d.campaign_id = campaigns.id), 0)"
    )
    op.drop_constraint(
        op.f("uq_donation_simulations_idempotency_key"), "donation_simulations", type_="unique"
    )
    op.drop_column("donation_simulations", "idempotency_key")
