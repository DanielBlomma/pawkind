import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const read = `
import json, os
from sqlalchemy import create_engine, inspect, text
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    names = sorted(inspect(c).get_table_names())
    q = "SELECT count(*), md5(coalesce(string_agg(t::text, '|' ORDER BY t::text), '')) FROM {} t"
    print(json.dumps({n: list(c.execute(text(q.format(n))).one()) for n in names}))
`;

/** The row count and a checksum of the rows of each table in the database of the API. */
export const tables = (): Record<string, [number, string]> =>
  JSON.parse(execFileSync("uv", ["run", "python", "-c", read], { cwd: api, stdio: "pipe" }).toString());
