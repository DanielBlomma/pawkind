import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;
const python = (code: string, ...args: string[]) =>
  execFileSync("uv", ["run", "python", "-c", code, ...args], { cwd: api, stdio: "pipe" }).toString();

// The column is "id" or "idempotency_key", from this file only.
const select = `
import json, os, sys
from sqlalchemy import create_engine, text
q = text("SELECT d.id, c.slug, d.amount FROM donation_simulations d JOIN campaigns c ON c.id = d.campaign_id"
         f" WHERE d.{sys.argv[1]} = CAST(:v AS uuid)")
with create_engine(os.environ["DATABASE_URL"]).connect() as c:
    rows = c.execute(q, {"v": sys.argv[2]}).all()
print(json.dumps([{"reference": str(r[0]), "campaignId": r[1], "amount": float(r[2])} for r in rows]))
`;
type DonationRecord = { reference: string; campaignId: string; amount: number };

/** The donation records in the database of the API that have this idempotency key. */
export const recordsOfKey = (key: string): DonationRecord[] => JSON.parse(python(select, "idempotency_key", key));

/** The donation records in the database of the API with this id (the receipt reference). */
export const recordsWithId = (reference: string): DonationRecord[] => JSON.parse(python(select, "id", reference));

const reset = `
import os
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(text("DELETE FROM donation_simulations WHERE idempotency_key IS NOT NULL"))
    c.execute(text("DELETE FROM sponsor_preferences WHERE idempotency_key IS NOT NULL"))
`;

/** Deletes the donations and sponsorships of the e2e tests. They have an idempotency key; the seed records have none. */
export function deleteTestDonations() {
  python(reset);
}
