import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;

// Each row of each table as text: text, JSON, JSONB and bytea (as \x hex) columns are all in it.
const scan = `
import json, os, sys
from sqlalchemy import create_engine, inspect, text
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    rows = ((t, r) for t in inspect(c).get_table_names() for (r,) in c.execute(text(f'SELECT x::text FROM "{t}" x')))
    print(json.dumps(sorted({t for t, r in rows if any(n in r for n in sys.argv[1:])})))
`;

/** The marker text in plain, base64 and hex form. */
export const forms = (marker: string) => [marker, Buffer.from(marker).toString("base64"), Buffer.from(marker).toString("hex")];

/** The tables of the API database with a row that has one of these texts. */
export function tablesWith(texts: string[]): string[] {
  return JSON.parse(execFileSync("uv", ["run", "python", "-c", scan, ...texts], { cwd: api, encoding: "utf8" }));
}
