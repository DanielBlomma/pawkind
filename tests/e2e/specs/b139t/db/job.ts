import { execFileSync } from "node:child_process";

import { sql } from "../../b28/db";

const workflows = new URL("../../../../../services/workflows", import.meta.url).pathname;
const stubWorker = new URL("./stub_worker.py", import.meta.url).pathname;
export type Mode = "valid" | "new-fact" | "extra-field" | "error";

/** The real worker and Share kit workflow run the held job (b28t/hold.ts), with the model stub in this mode. */
export function runStub(kind: string, mode: Mode) {
  const env = { ...process.env, PYTHONPATH: "../api:." };
  execFileSync("uv", ["run", "--locked", "python", stubWorker, kind, mode], { cwd: workflows, env, stdio: "pipe" });
}

const job = `FROM workflow_runs w JOIN campaigns c ON w.idempotency_key = 'share_kit:' || c.id WHERE c.slug = :slug`;

/** The state of the Share kit job, its model, and each different [source, fallback, template] of its 6 texts. */
export function shareJob(slug: string) {
  const texts = `SELECT jsonb_agg(DISTINCT jsonb_build_array(t->>'source', t->>'fallback', t->>'template'))
    FROM jsonb_array_elements(w.data->'share_kit'->'texts') t`;
  return sql(`SELECT w.state, w.data->'share_kit'->>'model', (${texts}) ${job}`, { slug });
}

/** The id of the job row, its state, and if its deadline has passed. */
export const deadline = (slug: string) => sql(`SELECT w.id::text, w.state, w.deadline_at < clock_timestamp() ${job}`, { slug });

/** The deadline of the job passes now: the API gives "failed" for it (share_kit_job.failed). */
export const expire = (slug: string) =>
  sql(`UPDATE workflow_runs w SET deadline_at = clock_timestamp() - interval '1 second' FROM campaigns c
    WHERE w.idempotency_key = 'share_kit:' || c.id AND c.slug = :slug`, { slug });

/** The number of Share kit jobs of the campaign. */
export const jobCount = (slug: string) => sql(`SELECT count(*) ${job}`, { slug });
