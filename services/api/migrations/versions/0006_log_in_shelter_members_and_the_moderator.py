"""Log in shelter members and the moderator: password hashes and login sessions (B-19)

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-18

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: str | Sequence[str] | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TIME = sa.DateTime(timezone=True)


def record_columns() -> list[sa.Column[object]]:
    return [
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("created_at", TIME, server_default=sa.text("now()"), nullable=False),
    ]


def upgrade() -> None:
    # No member row exists before B-19, so a required column without a default is safe.
    op.add_column("members", sa.Column("password_hash", sa.String(200), nullable=False))
    op.drop_constraint("uq_members_shelter_email", "members", type_="unique")
    op.create_unique_constraint(op.f("uq_members_email"), "members", ["email"])
    op.create_check_constraint(
        op.f("ck_members_email_lower_case"), "members", "email = lower(email)"
    )
    op.create_table(
        "moderators",
        sa.Column("email", sa.String(320), nullable=False),
        sa.Column("password_hash", sa.String(200), nullable=False),
        *record_columns(),
        sa.CheckConstraint("email = lower(email)", name=op.f("ck_moderators_email_lower_case")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_moderators")),
        sa.UniqueConstraint("email", name=op.f("uq_moderators_email")),
    )
    op.create_table(
        "login_sessions",
        sa.Column("token_hash", sa.String(64), nullable=False),
        sa.Column("member_id", sa.Uuid(), nullable=True),
        sa.Column("moderator_id", sa.Uuid(), nullable=True),
        sa.Column("expires_at", TIME, nullable=False),
        *record_columns(),
        sa.CheckConstraint(
            "num_nonnulls(member_id, moderator_id) = 1", name=op.f("ck_login_sessions_one_account")
        ),
        sa.ForeignKeyConstraint(
            ["member_id"],
            ["members.id"],
            name=op.f("fk_login_sessions_member_id_members"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["moderator_id"],
            ["moderators.id"],
            name=op.f("fk_login_sessions_moderator_id_moderators"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_login_sessions")),
        sa.UniqueConstraint("token_hash", name=op.f("uq_login_sessions_token_hash")),
    )
    for column in ("member_id", "moderator_id"):
        op.create_index(op.f(f"ix_login_sessions_{column}"), "login_sessions", [column])


def downgrade() -> None:
    op.drop_table("login_sessions")
    op.drop_table("moderators")
    op.drop_constraint(op.f("ck_members_email_lower_case"), "members", type_="check")
    op.drop_constraint(op.f("uq_members_email"), "members", type_="unique")
    op.create_unique_constraint("uq_members_shelter_email", "members", ["shelter_id", "email"])
    op.drop_column("members", "password_hash")
