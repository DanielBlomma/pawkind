import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;

// The audit events and the revisions of one campaign, read in the database of the API.
const read = `
import json, os, sys
from sqlalchemy import create_engine, text
events = text("""SELECT e.action, r.number, m.email, e.created_at FROM audit_events e
  JOIN campaign_revisions r ON r.id = e.target_id JOIN campaigns c ON c.id = r.campaign_id
  JOIN members m ON m.id = e.actor_member_id WHERE c.slug = :slug ORDER BY e.created_at, r.number""")
revisions = text("""SELECT r.number, r.content FROM campaign_revisions r
  JOIN campaigns c ON c.id = r.campaign_id WHERE c.slug = :slug ORDER BY r.number""")
status = text("SELECT status FROM campaigns WHERE slug = :slug")
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    slug = {"slug": sys.argv[1]}
    print(json.dumps({
        "events": [[a, n, m, t.isoformat()] for a, n, m, t in c.execute(events, slug)],
        "revisions": [[n, content] for n, content in c.execute(revisions, slug)],
        "status": c.execute(status, slug).scalar(),
    }))
`;

export type Event = [action: string, revision: number, email: string, time: string];
export interface Stored {
  events: Event[];
  revisions: [number, { locale: string; facts: Record<string, unknown>; parts: Record<string, string> }][];
  status: string | null;
}

/** The audit events (oldest first), the revisions and the status of the campaign in the database. */
export function stored(campaign: string): Stored {
  return JSON.parse(execFileSync("uv", ["run", "python", "-c", read, campaign], { cwd: api, encoding: "utf8" }));
}
