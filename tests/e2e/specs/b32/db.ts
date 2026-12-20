import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;
const run = (code: string, text: string) =>
  execFileSync("uv", ["run", "python", "-c", code, text], { cwd: api, encoding: "utf8" });

// The audit events of the updates with this text (en or ms): the action, the target type and the email of the member.
const events = `
import json, os, sys
from sqlalchemy import create_engine, text
query = text("""SELECT e.action, e.target_type, m.email FROM audit_events e
  JOIN progress_updates u ON u.id = e.target_id JOIN members m ON m.id = e.actor_member_id
  WHERE :text IN (u.text ->> 'en', u.text ->> 'ms')""")
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    print(json.dumps([list(row) for row in c.execute(query, {"text": sys.argv[1]})]))
`;

// Deletes the updates with this text in en or ms and their audit events. The seed updates stay.
const remove = `
import os, sys
from sqlalchemy import create_engine, text
ids = "SELECT id FROM progress_updates WHERE is_demo = false AND (text ->> 'en' = :t OR text ->> 'ms' = :t)"
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text(f"DELETE FROM audit_events WHERE target_id IN ({ids})"), {"t": sys.argv[1]})
    c.execute(text(f"DELETE FROM progress_updates WHERE id IN ({ids})"), {"t": sys.argv[1]})
`;

/** [action, target type, member email] of each audit event of the updates with this text. */
export const updateEvents = (text: string): string[][] => JSON.parse(run(events, text));

/** Deletes the updates of a test, so that the campaign page of other tests does not change. */
export const deleteUpdates = (text: string) => void run(remove, text);
