"""The review queue of the moderator: rejected status, decision reasons and reports (B-26)

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-18

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0008"
down_revision: str | Sequence[str] | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TIME = sa.DateTime(timezone=True)
CAMPAIGN = "status IN ('draft', 'in_review', 'published'{})"
SHELTER = "review_status IN ('waiting_for_review', 'approved'{})"
REASONS = "reason IN ('duplicate', 'photo_not_own', 'wrong_facts', 'other')"


def record_columns() -> list[sa.Column[object]]:
    return [
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("created_at", TIME, server_default=sa.text("now()"), nullable=False),
    ]


def statuses(extra: str) -> None:
    """Replace the CHECK of the campaign status and of the shelter review status."""
    for table, check in (("campaigns", CAMPAIGN), ("shelters", SHELTER)):
        column = "status" if table == "campaigns" else "review_status"
        name = op.f(f"ck_{table}_{column}_is_known")
        op.drop_constraint(name, table, type_="check")
        op.create_check_constraint(name, table, check.format(extra))


def upgrade() -> None:
    statuses(", 'rejected'")
    op.add_column("audit_events", sa.Column("actor_moderator_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        op.f("fk_audit_events_actor_moderator_id_moderators"),
        "audit_events",
        "moderators",
        ["actor_moderator_id"],
        ["id"],
    )
    op.create_table(
        "decision_reasons",
        sa.Column("audit_event_id", sa.Uuid(), nullable=False),
        sa.Column("reason", sa.String(500), nullable=False),
        *record_columns(),
        sa.ForeignKeyConstraint(
            ["audit_event_id"],
            ["audit_events.id"],
            name=op.f("fk_decision_reasons_audit_event_id_audit_events"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_decision_reasons")),
        sa.UniqueConstraint("audit_event_id", name=op.f("uq_decision_reasons_audit_event_id")),
    )
    op.create_table(
        "campaign_reports",
        sa.Column("campaign_id", sa.Uuid(), nullable=False),
        sa.Column("reason", sa.String(20), nullable=False),
        sa.Column("note", sa.String(500), nullable=True),
        sa.Column("closed_at", TIME, nullable=True),
        sa.Column("shelter_id", sa.Uuid(), nullable=False),
        *record_columns(),
        sa.CheckConstraint(REASONS, name=op.f("ck_campaign_reports_reason_is_known")),
        sa.ForeignKeyConstraint(
            ["campaign_id"],
            ["campaigns.id"],
            name=op.f("fk_campaign_reports_campaign_id_campaigns"),
        ),
        sa.ForeignKeyConstraint(
            ["shelter_id"], ["shelters.id"], name=op.f("fk_campaign_reports_shelter_id_shelters")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_campaign_reports")),
    )
    for column in ("campaign_id", "shelter_id"):
        op.create_index(op.f(f"ix_campaign_reports_{column}"), "campaign_reports", [column])


def downgrade() -> None:
    op.drop_table("campaign_reports")
    op.drop_table("decision_reasons")
    op.drop_constraint(
        op.f("fk_audit_events_actor_moderator_id_moderators"), "audit_events", type_="foreignkey"
    )
    # An event of a moderator has no actor after this. The rejected records wait for review again.
    op.drop_column("audit_events", "actor_moderator_id")
    op.execute("UPDATE campaigns SET status = 'in_review' WHERE status = 'rejected'")
    op.execute(
        "UPDATE shelters SET review_status = 'waiting_for_review' WHERE review_status = 'rejected'"
    )
    statuses("")
