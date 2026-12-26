import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const read = `
import json, os, sys
from sqlalchemy import create_engine, text
q = "SELECT kind, campaign, amount, ua_class, ip_hash FROM visit_events WHERE session_id = CAST(:s AS uuid)"
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    rows = c.execute(text(q + " ORDER BY created_at"), {"s": sys.argv[1]}).all()
    every = c.execute(text("SELECT string_agg(t::text, '|') FROM visit_events t")).scalar() or ""
print(json.dumps({"rows": [[r[0], r[1], r[2] and float(r[2]), r[3], r[4]] for r in rows], "all": every}))
`;

/** The visit events of one tab id, and all rows of visit_events as text (B-72). */
export const visits = (session: string): { rows: unknown[][]; all: string } =>
  JSON.parse(execFileSync("uv", ["run", "python", "-c", read, session], { cwd: api, stdio: "pipe" }).toString());

const remove = `
import os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text("DELETE FROM visit_events WHERE session_id = ANY(CAST(:ids AS uuid[]))"), {"ids": sys.argv[1:]})
`;

/** Deletes the visit events of these tab ids only. The events of the other tests stay. */
export const removeVisits = (sessions: string[]) =>
  execFileSync("uv", ["run", "python", "-c", remove, ...sessions], { cwd: api, stdio: "pipe" });
