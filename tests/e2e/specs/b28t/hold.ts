import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

import { sql } from "../b28/db";

const workflows = new URL("../../../../services/workflows", import.meta.url).pathname;
const stubWorker = new URL("./stub_worker.py", import.meta.url).pathname;

/**
 * A BEFORE INSERT trigger gives each new draft job of the shelter of the member a kind of its own. Thus the worker
 * of the e2e run never takes it. It gives the kind, which is also the name of the trigger.
 */
export function holdJobs(email: string) {
  const kind = `b28t_${randomUUID().replaceAll("-", "")}`;
  const shelter = `(SELECT shelter_id FROM members WHERE email = '${email}')`;
  sql(`CREATE FUNCTION ${kind}() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF NEW.shelter_id = ${shelter} THEN NEW.kind = '${kind}'; END IF; RETURN NEW; END $$`);
  sql(`CREATE TRIGGER ${kind} BEFORE INSERT ON workflow_runs FOR EACH ROW EXECUTE FUNCTION ${kind}()`);
  return kind;
}

export function release(kind: string) {
  sql(`DROP TRIGGER IF EXISTS ${kind} ON workflow_runs`);
  sql(`DROP FUNCTION IF EXISTS ${kind}()`);
}

/** The real worker and draft workflow run the held job, with a model stub in place of the paid model. */
export function runStub(kind: string, mode: "warm" | "invented" | "failed" | "timeout" | `reply:${string}`) {
  const env = { ...process.env, PYTHONPATH: "../api:." };
  execFileSync("uv", ["run", "--locked", "python", stubWorker, kind, mode], { cwd: workflows, env });
}
