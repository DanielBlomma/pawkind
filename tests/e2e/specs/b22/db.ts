import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;

// The audit events of one campaign in the database of the API: the action, the revision and the email of the member.
const events = `
import json, os, sys
from sqlalchemy import create_engine, text
query = text("""SELECT e.action, r.number, m.email FROM audit_events e
  JOIN campaign_revisions r ON r.id = e.target_id JOIN campaigns c ON c.id = r.campaign_id
  JOIN members m ON m.id = e.actor_member_id WHERE c.slug = :slug ORDER BY e.created_at, r.number""")
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    print(json.dumps([list(row) for row in c.execute(query, {"slug": sys.argv[1]})]))
`;

/** [action, revision number, member email] of each audit event of the campaign, oldest first. */
export function auditEvents(campaign: string): [string, number, string][] {
  return JSON.parse(execFileSync("uv", ["run", "python", "-c", events, campaign], { cwd: api, encoding: "utf8" }));
}
