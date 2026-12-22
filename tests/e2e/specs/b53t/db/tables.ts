import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const read = `
import json, os
from sqlalchemy import create_engine, inspect, text
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    # The demo reset keeps the anonymous visit events for 30 days (B-72, docs/event-log.md).
    names = sorted(set(inspect(c).get_table_names()) - {"visit_events"})
    # Each reset gives the published demo campaigns new seed times "now - N days" (B-73).
    row = {"campaigns": "(to_jsonb(t) - 'published_at')::text"}
    q = "SELECT count(*), md5(coalesce(string_agg({0}, '|' ORDER BY {0}), '')) FROM {1} t"
    print(json.dumps({n: list(c.execute(text(q.format(row.get(n, "t::text"), n))).one()) for n in names}))
`;

/** The row count and a checksum of the rows of each table in the database of the API. */
export const tables = (): Record<string, [number, string]> =>
  JSON.parse(execFileSync("uv", ["run", "python", "-c", read], { cwd: api, stdio: "pipe" }).toString());
