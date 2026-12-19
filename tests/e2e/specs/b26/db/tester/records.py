"""Database checks of the B-26 tester specs. Input: JSON on stdin. Output: JSON on stdout.

"events": the audit events of one shelter (by name) or campaign (by slug), oldest first.
"state": the status, the id (slug) and the report counts of the shelter or campaign.
"fault": add ("on": true) or remove a trigger that makes each INSERT for this record fail.
"""

import json
import os
import sys

from sqlalchemy import create_engine, text

engine = create_engine(os.environ["DATABASE_URL"], hide_parameters=True)
data = json.load(sys.stdin)
TARGET = {
    "shelter": "SELECT id, slug, review_status AS status FROM shelters WHERE name = :name",
    "campaign": "SELECT id, slug, status FROM campaigns WHERE slug = :name",
}
FAULT = {
    "shelter": ("shelter", "audit_events", "target_id"),
    "campaign": ("campaign", "audit_events", "target_id"),
    "report": ("campaign", "campaign_reports", "campaign_id"),
}


def one(connection, kind: str, name: str):
    return connection.execute(text(TARGET[kind]), {"name": name}).one()


def events() -> list[dict]:
    sql = """SELECT e.action, e.target_type, m.email AS moderator,
        e.actor_member_id IS NOT NULL AS by_member, r.reason,
        e.shelter_id = (SELECT shelter_id FROM campaigns WHERE id = e.target_id
                        UNION SELECT id FROM shelters WHERE id = e.target_id) AS own_tenant
        FROM audit_events e LEFT JOIN moderators m ON m.id = e.actor_moderator_id
        LEFT JOIN decision_reasons r ON r.audit_event_id = e.id
        WHERE e.target_id = :id ORDER BY e.created_at, e.id"""
    with engine.connect() as connection:
        target = one(connection, data["kind"], data["name"])
        return [dict(row._mapping) for row in connection.execute(text(sql), {"id": target.id})]


def state() -> dict:
    sql = """SELECT count(*) AS reports, count(*) FILTER (WHERE closed_at IS NULL) AS open
        FROM campaign_reports WHERE campaign_id = :id"""
    with engine.connect() as connection:
        target = one(connection, data["kind"], data["name"])
        counts = connection.execute(text(sql), {"id": target.id}).one()
        return {"id": target.slug, "status": target.status, **counts._mapping}


def fault() -> None:
    kind, table, column = FAULT[data["what"]]
    with engine.begin() as connection:
        target = one(connection, kind, data["name"])
        name = f"e2e_fault_{data['what']}_{target.id.hex}"
        connection.execute(text(f"DROP TRIGGER IF EXISTS {name} ON {table}"))
        connection.execute(text(f"DROP FUNCTION IF EXISTS {name}()"))
        if data["on"]:
            check = f"IF NEW.{column} = '{target.id}' THEN RAISE EXCEPTION 'e2e fault'; END IF;"
            body = f"BEGIN {check} RETURN NEW; END"
            create = f"CREATE FUNCTION {name}() RETURNS trigger LANGUAGE plpgsql AS $${body}$$"
            connection.execute(text(create))
            on = f"BEFORE INSERT ON {table} FOR EACH ROW EXECUTE FUNCTION {name}()"
            connection.execute(text(f"CREATE TRIGGER {name} {on}"))


result = {"events": events, "state": state, "fault": fault}[sys.argv[1]]()
print(json.dumps(result, default=str))
