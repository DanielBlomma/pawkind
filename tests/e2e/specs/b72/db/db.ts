import { execFileSync, spawn } from "node:child_process";

const apiDir = new URL("../../../../../services/api", import.meta.url).pathname;
const py = (code: string, ...args: string[]) =>
  execFileSync("uv", ["run", "python", "-c", code, ...args], { cwd: apiDir, stdio: "pipe" }).toString();
const db = `import os, sys
from sqlalchemy import create_engine, text
e = create_engine(os.environ["DATABASE_URL"])
`;

/** Delete all visit events, so that the queue has only the sessions of the test (db project: one at a time). */
export const clearEvents = () => py(`${db}with e.begin() as c: c.execute(text("DELETE FROM visit_events"))`);

/** A second database session holds an exclusive lock on visit_events, so the queue of the API waits (no answer). */
export function lockEvents(seconds: number) {
  const code = `${db}with e.begin() as c:
    c.execute(text("LOCK TABLE visit_events IN ACCESS EXCLUSIVE MODE")); print("locked", flush=True)
    c.execute(text("SELECT pg_sleep(:s)"), {"s": float(sys.argv[1])})`;
  const child = spawn("uv", ["run", "python", "-c", code, String(seconds)], { cwd: apiDir });
  const ended = new Promise((done) => child.once("exit", done));
  // An object, because a promise that resolves with a promise waits for it.
  return new Promise<{ ended: Promise<unknown> }>((done) => child.stdout.once("data", () => done({ ended })));
}

/** The rows of these donations (by receipt reference) as text, in the order of the references. */
export const donationRows = (refs: string[]): string[] =>
  JSON.parse(
    py(`${db}import json
q = "SELECT t::text FROM donation_simulations t WHERE id = CAST(:i AS uuid)"
with e.connect() as c: print(json.dumps([c.execute(text(q), {"i": i}).scalar() for i in sys.argv[1:]]))`, ...refs),
  );
