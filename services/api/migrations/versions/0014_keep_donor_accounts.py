"""Optional donor accounts: the donations and the follows of a donor (B-119)

Revision ID: 0014
Revises: 0013
Create Date: 2026-12-22

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0014"
down_revision: str | Sequence[str] | None = "0013"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TIME = sa.DateTime(timezone=True)
ONE_OF_TWO = "num_nonnulls(member_id, moderator_id) = 1"
ONE_OF_THREE = "num_nonnulls(member_id, moderator_id, donor_id) = 1"


def record_columns() -> list[sa.Column[object]]:
    return [
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("created_at", TIME, server_default=sa.text("now()"), nullable=False),
    ]


def donor_link(table: str, ondelete: str) -> None:
    op.add_column(table, sa.Column("donor_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        op.f(f"fk_{table}_donor_id_donors"),
        table,
        "donors",
        ["donor_id"],
        ["id"],
        ondelete=ondelete,
    )
    op.create_index(op.f(f"ix_{table}_donor_id"), table, ["donor_id"])


def upgrade() -> None:
    op.create_table(
        "donors",
        sa.Column("email", sa.String(320), nullable=False),
        sa.Column("password_hash", sa.String(200), nullable=False),
        *record_columns(),
        sa.CheckConstraint("email = lower(email)", name=op.f("ck_donors_email_lower_case")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_donors")),
        sa.UniqueConstraint("email", name=op.f("uq_donors_email")),
    )
    op.create_table(
        "donor_follows",
        sa.Column("donor_id", sa.Uuid(), nullable=False),
        sa.Column("campaign_id", sa.Uuid(), nullable=False),
        *record_columns(),
        sa.ForeignKeyConstraint(
            ["donor_id"],
            ["donors.id"],
            name=op.f("fk_donor_follows_donor_id_donors"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["campaign_id"],
            ["campaigns.id"],
            name=op.f("fk_donor_follows_campaign_id_campaigns"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_donor_follows")),
        sa.UniqueConstraint("donor_id", "campaign_id", name="uq_donor_follows_donor_campaign"),
    )
    donor_link("login_sessions", "CASCADE")
    op.drop_constraint(op.f("ck_login_sessions_one_account"), "login_sessions", type_="check")
    op.create_check_constraint(
        op.f("ck_login_sessions_one_account"), "login_sessions", ONE_OF_THREE
    )
    donor_link("donation_simulations", "SET NULL")
    op.add_column("donation_simulations", sa.Column("claim_token_hash", sa.Uuid(), nullable=True))


def downgrade() -> None:
    op.drop_column("donation_simulations", "claim_token_hash")
    op.drop_index(op.f("ix_donation_simulations_donor_id"), table_name="donation_simulations")
    op.drop_column("donation_simulations", "donor_id")
    # The sessions of donors cannot stay: the old check needs a member or the moderator.
    op.execute("DELETE FROM login_sessions WHERE donor_id IS NOT NULL")
    op.drop_constraint(op.f("ck_login_sessions_one_account"), "login_sessions", type_="check")
    op.create_check_constraint(op.f("ck_login_sessions_one_account"), "login_sessions", ONE_OF_TWO)
    op.drop_index(op.f("ix_login_sessions_donor_id"), table_name="login_sessions")
    op.drop_column("login_sessions", "donor_id")
    op.drop_table("donor_follows")
    op.drop_table("donors")
