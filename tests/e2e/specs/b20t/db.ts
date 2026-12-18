import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;
const run = (args: string[]) => execFileSync("uv", ["run", ...args], { cwd: api, stdio: "pipe" });

const changeMilo = `
import json, os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text("UPDATE campaigns SET name = CAST(:n AS jsonb), raised_amount = 345 WHERE slug = 'milo-vaccines'"),
              {"n": json.dumps({"en": sys.argv[1], "ms": sys.argv[2]})})
`;

/** Changes the seeded name (en and ms) and the raised amount of milo-vaccines in the database of the API. */
export function changeMiloInDatabase(en: string, ms: string) {
  run(["python", "-c", changeMilo, en, ms]);
}

/** The seed sets each demo row back to the fixture values. */
export function seedAgain() {
  run(["python", "-m", "app.seed"]);
}
