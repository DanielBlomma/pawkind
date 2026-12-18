import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const read = `
import json, os
from sqlalchemy import create_engine, text
out = {}
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    for t in ("donation_simulations", "sponsor_preferences"):
        demo = sorted(str(r[0]) for r in c.execute(text(f"SELECT id FROM {t} WHERE is_demo")))
        other = c.execute(text(f"SELECT count(*) FROM {t} WHERE NOT is_demo")).scalar()
        out[t] = {"demo": demo, "session": other}
print(json.dumps(out))
`;
type Rows = { demo: string[]; session: number };

/** The ids of the demo rows and the number of session rows (is_demo false) of the two tables. */
export const rows = (): Record<"donation_simulations" | "sponsor_preferences", Rows> =>
  JSON.parse(execFileSync("uv", ["run", "python", "-c", read], { cwd: api, stdio: "pipe" }).toString());
