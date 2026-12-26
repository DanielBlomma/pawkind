import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

const api = new URL("../../../../services/api", import.meta.url).pathname;
const run = (code: string, args: string[]) => execFileSync("uv", ["run", "python", "-c", code, ...args], { cwd: api, stdio: "pipe" });
const connect = `
import os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
`;

const insert = `${connect}
    query = text("INSERT INTO donation_simulations (id, shelter_id, campaign_id, amount) "
                 "SELECT CAST(:id AS uuid), shelter_id, id, :amount FROM campaigns WHERE slug = :slug")
    assert c.execute(query, {"id": sys.argv[1], "slug": sys.argv[2], "amount": sys.argv[3]}).rowcount == 1
`;
const remove = `${connect}
    c.execute(text("DELETE FROM donation_simulations WHERE id = CAST(:id AS uuid)"), {"id": sys.argv[1]})
`;

/** Adds one donation of each amount to its campaign, does the work, and always deletes these donations. */
export async function withDonations(amounts: Record<string, number>, work: () => Promise<void>) {
  const rows = Object.entries(amounts).map(([slug, amount]) => ({ id: randomUUID(), slug, amount: String(amount) }));
  try {
    for (const { id, slug, amount } of rows) run(insert, [id, slug, amount]);
    await work();
  } finally {
    for (const { id } of rows) run(remove, [id]);
  }
}
