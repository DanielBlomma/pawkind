"""The tables where each row belongs to one shelter (the tenant).

Each table in this list has a shelter_id that is not null, with a foreign key to shelters.
The shelters table is the tenant itself. sponsor_preferences is not tenant-scoped, because one
sponsorship can go to campaigns of many shelters.
"""

TENANT_SCOPED_TABLES = frozenset(
    {
        "members",
        "animals",
        "campaigns",
        "media_assets",
        "evidence",
        "campaign_revisions",
        "donation_simulations",
        "progress_updates",
        "model_results",
        "workflow_runs",
        "audit_events",
        "campaign_reports",
        "team_members",
    }
)
