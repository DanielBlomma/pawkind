import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;

// The column and its type come from this file only.
const select = `
import json, os, sys
from sqlalchemy import create_engine, text
q = text("SELECT s.id, s.amount, ARRAY(SELECT c.slug FROM unnest(s.campaign_ids) WITH ORDINALITY u(id, n)"
         " LEFT JOIN campaigns c ON c.id = u.id ORDER BY u.n) FROM sponsor_preferences s"
         f" WHERE s.{sys.argv[1]} = CAST(:v AS {sys.argv[2]})")
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    rows = c.execute(q, {"v": sys.argv[3]}).all()
print(json.dumps([{"reference": str(r[0]), "amount": float(r[1]), "campaignIds": list(r[2])} for r in rows]))
`;
type SponsorshipRecord = { reference: string; amount: number; campaignIds: (string | null)[] };

const records = (column: string, type: string, value: string): SponsorshipRecord[] =>
  JSON.parse(execFileSync("uv", ["run", "python", "-c", select, column, type, value], { cwd: api }).toString());

/** The sponsorship records in the database of the API with this amount, with the campaigns in their sequence. An unknown campaign is null. */
export const recordsOfAmount = (amount: number) => records("amount", "numeric", String(amount));

/** The sponsorship records in the database of the API with this idempotency key. */
export const recordsOfKey = (key: string) => records("idempotency_key", "uuid", key);
