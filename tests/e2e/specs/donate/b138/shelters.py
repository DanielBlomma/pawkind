"""Remove a shelter of the B-138 e2e tests and each record of it. Input: the slug of the shelter.

The sequence follows the foreign keys: first the records that point to other records of the shelter.
The login sessions of the members go with the members (ON DELETE CASCADE).
"""

import os
import sys

from sqlalchemy import create_engine, text

TABLES = (
    "model_results",
    "campaign_reports",
    "donation_simulations",
    "evidence",
    "progress_updates",
    "campaign_revisions",
    "workflow_runs",
    "media_assets",
    "team_members",
    "campaigns",
    "animals",
)
shelter = "(SELECT id FROM shelters WHERE slug = :slug)"
events = f"SELECT id FROM audit_events WHERE shelter_id = {shelter} OR target_id = {shelter}"
data = {"slug": sys.argv[1]}

with create_engine(os.environ["DATABASE_URL"], hide_parameters=True).begin() as connection:
    reasons = f"DELETE FROM decision_reasons WHERE audit_event_id IN ({events})"
    connection.execute(text(reasons), data)
    connection.execute(text(f"DELETE FROM audit_events WHERE id IN ({events})"), data)
    for table in TABLES:
        connection.execute(text(f"DELETE FROM {table} WHERE shelter_id = {shelter}"), data)
    connection.execute(text(f"DELETE FROM members WHERE shelter_id = {shelter}"), data)
    connection.execute(text("DELETE FROM shelters WHERE slug = :slug"), data)
