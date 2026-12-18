import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;
const run = (args: string[]) => execFileSync("uv", ["run", ...args], { cwd: api, stdio: "pipe" });

// One test donation with a fixed id: RM 225 added to the seeded RM 120 of milo-vaccines gives RM 345.
const donation = "00000000-0000-4000-8000-000000000345";
const changeMilo = `
import json, os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text("UPDATE campaigns SET name = CAST(:n AS jsonb) WHERE slug = 'milo-vaccines'"),
              {"n": json.dumps({"en": sys.argv[1], "ms": sys.argv[2]})})
    c.execute(text("INSERT INTO donation_simulations (id, shelter_id, campaign_id, amount) SELECT '${donation}', shelter_id, id, 225 FROM campaigns WHERE slug = 'milo-vaccines' ON CONFLICT (id) DO NOTHING"))
`;
const removeDonation = `
import os
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text("DELETE FROM donation_simulations WHERE id = '${donation}'"))
`;

/** Changes the seeded name (en and ms) and the raised amount of milo-vaccines in the database of the API. */
export function changeMiloInDatabase(en: string, ms: string) {
  run(["python", "-c", changeMilo, en, ms]);
}

/** Removes the test donation. Then the seed sets each demo row back to the fixture values. */
export function seedAgain() {
  run(["python", "-c", removeDonation]);
  run(["python", "-m", "app.seed"]);
}
