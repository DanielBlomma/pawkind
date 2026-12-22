import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;
const run = (code: string, value: string) =>
  execFileSync("uv", ["run", "python", "-c", code, value], { cwd: api, encoding: "utf8" }).trim();
const query = (sql: string) => `
import os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    print(c.execute(text("${sql}"), {"v": sys.argv[1]}).scalar() or "")
`;

/** The email of the donor account that has the donation with this reference, or "" (no account). */
export const accountOfReceipt = (reference: string) =>
  run(query("SELECT o.email FROM donation_simulations d JOIN donors o ON o.id = d.donor_id WHERE d.id = CAST(:v AS uuid)"), reference);

/** The number of donor accounts with this email (lower case). */
export const donorAccounts = (email: string) =>
  Number(run(query("SELECT count(*) FROM donors WHERE email = lower(:v)"), email));
