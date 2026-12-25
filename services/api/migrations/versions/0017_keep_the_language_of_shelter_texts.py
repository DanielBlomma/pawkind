"""The language and the translation of the about text and of the team texts (B-148)

Revision ID: 0017
Revises: 0016
Create Date: 2026-12-25

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision: str = "0017"
down_revision: str | Sequence[str] | None = "0016"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("shelters", sa.Column("about_locale", sa.String(2), nullable=True))
    op.add_column("shelters", sa.Column("about_translation", sa.Text(), nullable=True))
    op.add_column("shelters", sa.Column("about_job", sa.Uuid(), nullable=True))
    op.create_check_constraint(
        op.f("ck_shelters_about_locale_is_known"), "shelters", "about_locale IN ('en', 'ms')"
    )
    op.add_column("team_members", sa.Column("locale", sa.String(2), nullable=True))
    op.add_column("team_members", sa.Column("translation", JSONB(), nullable=True))
    op.add_column("team_members", sa.Column("translation_job", sa.Uuid(), nullable=True))
    op.create_check_constraint(
        op.f("ck_team_members_locale_is_known"), "team_members", "locale IN ('en', 'ms')"
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_team_members_locale_is_known"), "team_members", type_="check")
    for column in ("translation_job", "translation", "locale"):
        op.drop_column("team_members", column)
    op.drop_constraint(op.f("ck_shelters_about_locale_is_known"), "shelters", type_="check")
    for column in ("about_job", "about_translation", "about_locale"):
        op.drop_column("shelters", column)
