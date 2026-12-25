"""Records of the B-32 tester e2e specs in the API database. Input: JSON on stdin.

"plant": the private data of criterion 4 in the stored records of a campaign (by slug).
"model": the AI draft job of the campaign is a finished model draft with this model name.
"updates": the number of progress updates with this text.
"drop": the campaign and each record that belongs to it.
"""

import json
import os
import sys

from sqlalchemy import create_engine, text

engine = create_engine(os.environ["DATABASE_URL"], hide_parameters=True)
data = json.load(sys.stdin)
CAMPAIGN = "(SELECT id FROM campaigns WHERE slug = :slug)"
JOB = f"idempotency_key = 'campaign_draft:' || {CAMPAIGN}"
# B-66: the send also starts a translation job.
KEYS = f"'campaign_draft:' || {CAMPAIGN}, 'campaign_translation:' || {CAMPAIGN}"
JOBS = f"idempotency_key IN ({KEYS})"


def run(sql: str) -> int:
    with engine.begin() as connection:
        return connection.execute(text(sql), data).rowcount


def plant() -> None:
    draft = "jsonb_build_object('model', CAST(:model AS text), 'prompt', CAST(:private AS text), 'api_key', CAST(:secret AS text))"
    extra = f"jsonb_build_object('api_key', CAST(:secret AS text), 'prompt', CAST(:private AS text), 'draft', {draft})"
    assert run(f"UPDATE workflow_runs SET data = data || {extra}, error = :secret WHERE {JOB}") == 1
    report = "INSERT INTO campaign_reports (id, is_demo, created_at, shelter_id, campaign_id, reason, note)"
    values = "SELECT gen_random_uuid(), false, now(), shelter_id, id, 'other', :private FROM campaigns"
    assert run(f"{report} {values} WHERE slug = :slug") == 1


def model() -> None:
    draft = "jsonb_build_object('model', CAST(:model AS text), 'source', 'model')"
    sql = f"UPDATE workflow_runs SET state = 'succeeded', data = data || jsonb_build_object('draft', {draft})"
    assert run(f"{sql} WHERE {JOB}") == 1


def updates() -> None:
    sql = "SELECT count(*) FROM progress_updates WHERE :text IN (text ->> 'en', text ->> 'ms')"
    with engine.connect() as connection:
        print(connection.execute(text(sql), data).scalar_one())


def drop() -> None:
    targets = f"""SELECT id FROM campaign_revisions WHERE campaign_id = {CAMPAIGN}
        UNION SELECT id FROM progress_updates WHERE campaign_id = {CAMPAIGN} UNION SELECT {CAMPAIGN}"""
    events = f"SELECT id FROM audit_events WHERE target_id IN ({targets})"
    for sql in (
        f"DELETE FROM decision_reasons WHERE audit_event_id IN ({events})",
        f"DELETE FROM audit_events WHERE target_id IN ({targets})",
        f"DELETE FROM workflow_runs WHERE {JOBS}",
    ):
        run(sql)
    tables = ("progress_updates", "campaign_reports", "evidence", "media_assets", "campaign_revisions")
    for table in tables:
        run(f"DELETE FROM {table} WHERE campaign_id = {CAMPAIGN}")
    with engine.begin() as connection:
        sql = "DELETE FROM campaigns WHERE slug = :slug RETURNING animal_id"
        animal = connection.execute(text(sql), data).scalar_one()
        for table in ("media_assets WHERE animal_id", "animals WHERE id"):
            connection.execute(text(f"DELETE FROM {table} = :id"), {"id": animal})


{"plant": plant, "model": model, "updates": updates, "drop": drop}[sys.argv[1]]()
