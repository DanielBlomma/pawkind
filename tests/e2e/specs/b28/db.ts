import { execFileSync } from "node:child_process";

const api = new URL("../../../../services/api", import.meta.url).pathname;
const run = `import json, os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    rows = c.execute(text(sys.argv[1]), json.loads(sys.argv[2]))
    print(json.dumps([list(r) for r in rows] if rows.returns_rows else []))`;

/** One SQL statement on the database of the API, with bound values. It gives the rows. */
export function sql(statement: string, values: Record<string, string> = {}): unknown[][] {
  const args = ["run", "python", "-c", run, statement, JSON.stringify(values)];
  return JSON.parse(execFileSync("uv", args, { cwd: api, encoding: "utf8" }));
}

const job = `FROM workflow_runs w JOIN campaigns c ON w.idempotency_key = 'campaign_draft:' || c.id WHERE c.slug = :slug`;

/** The state of the draft job of the campaign, and the record of its draft. */
export function draftJob(slug: string) {
  const query = `SELECT w.state, w.data->'draft'->>'source', w.data->'draft'->>'fallback', w.data->'draft'->>'prompt_version' ${job}`;
  return sql(query, { slug });
}

/** Makes the job a finished AI draft with these parts, as the worker keeps it after a valid model reply. */
export function setAiDraft(slug: string, parts: Record<string, string>) {
  const draft = JSON.stringify({ source: "model", parts, template: "warm", fallback: null });
  sql(`UPDATE workflow_runs w SET state = 'succeeded', data = w.data || jsonb_build_object('draft', CAST(:draft AS jsonb)) FROM campaigns c WHERE w.idempotency_key = 'campaign_draft:' || c.id AND c.slug = :slug`, { slug, draft });
}
