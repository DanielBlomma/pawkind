"""Records with fixed times for the B-84 tester e2e specs. Input: JSON on stdin.

"seed": for the campaign (slug), 3 evidence rows, 3 open reports and 3 audit events of the moderator (email),
and 3 shelters that wait for review. The first shelter also gets 3 audit events. The sets use the given times.
"drop": the shelters of the tag and their audit events.
"""

import json
import os
import sys

from sqlalchemy import create_engine, text

engine = create_engine(os.environ["DATABASE_URL"], hide_parameters=True)
data = json.load(sys.stdin)
ACTIONS = ("reject", "approve", "reject")
SHELTERS = "SELECT id FROM shelters WHERE slug LIKE 'e2e-b84-' || :tag || '-%'"
NEW = "gen_random_uuid(), false, :at"
EVENT = f"""INSERT INTO audit_events (id, is_demo, created_at, shelter_id, actor_moderator_id, action,
    target_type, target_id) VALUES ({NEW}, :shelter, :moderator, :action, :kind, :target)"""
EVIDENCE = f"""INSERT INTO evidence (id, is_demo, created_at, shelter_id, campaign_id, uri, content_type)
    VALUES ({NEW}, :shelter, :target, :uri, 'application/pdf')"""
REPORT = f"""INSERT INTO campaign_reports (id, is_demo, created_at, shelter_id, campaign_id, reason, note)
    VALUES ({NEW}, :shelter, :target, 'other', :uri)"""
SHELTER = f"""INSERT INTO shelters (id, is_demo, created_at, slug, name) VALUES ({NEW}, :slug, :name)
    RETURNING id"""


def seed() -> None:
    with engine.begin() as c:
        sql = "SELECT id, shelter_id FROM campaigns WHERE slug = :slug"
        campaign = c.execute(text(sql), data).one()
        sql = "SELECT id FROM moderators WHERE email = :moderator"
        moderator = c.execute(text(sql), data).scalar_one()
        c.execute(text("DELETE FROM evidence WHERE campaign_id = :id"), {"id": campaign.id})
        first = None
        for i, at in enumerate(data["times"]):
            row = {"at": at, "shelter": campaign.shelter_id, "target": campaign.id, "uri": f"b84-{i}.pdf"}
            c.execute(text(EVIDENCE), row)
            c.execute(text(REPORT), row)
            action = {"moderator": moderator, "kind": "campaign", "action": f"campaign.{ACTIONS[i]}"}
            c.execute(text(EVENT), {**row, **action})
            shelter = c.execute(text(SHELTER), {"at": at, **data["shelters"][i]}).scalar_one()
            first = first or shelter
        for i, at in enumerate(data["times"]):
            action = {"moderator": moderator, "kind": "shelter", "action": f"shelter.{ACTIONS[i]}"}
            c.execute(text(EVENT), {"at": at, "shelter": first, "target": first, **action})


def drop() -> None:
    with engine.begin() as c:
        c.execute(text(f"DELETE FROM audit_events WHERE target_id IN ({SHELTERS})"), data)
        c.execute(text(f"DELETE FROM shelters WHERE id IN ({SHELTERS})"), data)


{"seed": seed, "drop": drop}[sys.argv[1]]()
