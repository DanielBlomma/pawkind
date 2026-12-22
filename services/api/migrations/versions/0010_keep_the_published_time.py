"""Keep the time when a campaign becomes public (B-73)

Revision ID: 0010
Revises: 0009
Create Date: 2026-12-21

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0010"
down_revision: str | Sequence[str] | None = "0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


# The deploy runs the migration before the new API replaces the old API. An approval of the old
# API in that interval does not set published_at, thus the database sets it.
FUNCTION = """
CREATE FUNCTION campaigns_published_at() RETURNS trigger AS $$
BEGIN
    IF NEW.status = 'published' AND NEW.published_at IS NULL THEN
        NEW.published_at := statement_timestamp();
    END IF;
    RETURN NEW;
END
$$ LANGUAGE plpgsql
"""
TRIGGER = """
CREATE TRIGGER campaigns_published_at BEFORE INSERT OR UPDATE OF status ON campaigns
FOR EACH ROW EXECUTE FUNCTION campaigns_published_at()
"""


def upgrade() -> None:
    op.add_column("campaigns", sa.Column("published_at", sa.DateTime(timezone=True)))
    # A campaign that is public now gets its creation time.
    op.execute("UPDATE campaigns SET published_at = created_at WHERE status = 'published'")
    op.execute(FUNCTION)
    op.execute(TRIGGER)


def downgrade() -> None:
    op.execute("DROP TRIGGER campaigns_published_at ON campaigns")
    op.execute("DROP FUNCTION campaigns_published_at()")
    op.drop_column("campaigns", "published_at")
