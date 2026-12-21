import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const read = `
import json, os
from sqlalchemy import create_engine, inspect, text
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    # B-33: each request to a rate-limited endpoint changes the counts. They are not demo or session data.
    names = sorted(n for n in inspect(c).get_table_names() if n != "rate_limit_counts")
    q = "SELECT count(*), md5(coalesce(string_agg(t::text, '|' ORDER BY t::text), '')) FROM {} t"
    print(json.dumps({n: list(c.execute(text(q.format(n))).one()) for n in names}))
`;

/** The row count and a checksum of the rows of each table in the database of the API, except the rate limit counts. */
export const tables = (): Record<string, [number, string]> =>
  JSON.parse(execFileSync("uv", ["run", "python", "-c", read], { cwd: api, stdio: "pipe" }).toString());
