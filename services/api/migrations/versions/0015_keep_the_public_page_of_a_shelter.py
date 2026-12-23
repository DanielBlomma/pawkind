"""The public page of a shelter: the about text and the team, with photos (B-75)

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

TIME = sa.DateTime(timezone=True)


def upgrade() -> None:
    op.add_column("shelters", sa.Column("about", sa.String(1000), nullable=True))
    op.create_table(
        "team_members",
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("role", sa.String(80), nullable=False),
        sa.Column("text", sa.String(300), nullable=False),
        sa.Column("consent", sa.Boolean(), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("created_at", TIME, server_default=sa.text("now()"), nullable=False),
        sa.Column("shelter_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(
            ["shelter_id"], ["shelters.id"], name=op.f("fk_team_members_shelter_id_shelters")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_team_members")),
    )
    op.create_index(op.f("ix_team_members_shelter_id"), "team_members", ["shelter_id"])
    op.add_column("media_assets", sa.Column("team_member_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        op.f("fk_media_assets_team_member_id_team_members"),
        "media_assets",
        "team_members",
        ["team_member_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_index(op.f("ix_media_assets_team_member_id"), "media_assets", ["team_member_id"])


def downgrade() -> None:
    op.drop_index(op.f("ix_media_assets_team_member_id"), table_name="media_assets")
    op.drop_column("media_assets", "team_member_id")
    op.drop_index(op.f("ix_team_members_shelter_id"), table_name="team_members")
    op.drop_table("team_members")
    op.drop_column("shelters", "about")
