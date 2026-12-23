import { spawn } from "node:child_process";
import { once } from "node:events";

import { expect } from "@playwright/test";

const workflows = new URL("../../../../services/workflows", import.meta.url).pathname;
const geminiWorker = new URL("./gemini_worker.py", import.meta.url).pathname;
// The case of gemini_worker.py, and the fallback code of the record.
export const cases = { "no-key": "unavailable", "wrong-key": "failed", "no-answer": "timeout", redirect: "failed" };
export type Case = keyof typeof cases;

/** Starts the Gemini worker for the held kind, and waits until its stub of the Gemini API runs. */
export async function startWorker(kind: string, mode: Case) {
  // "." first: services/api also has a package "tests".
  const env = { ...process.env, PYTHONPATH: ".:../api" };
  const child = spawn("uv", ["run", "--locked", "python", geminiWorker, kind, mode], { cwd: workflows, env });
  const [chunk] = await Promise.race([once(child.stdout, "data"), once(child, "exit")]);
  expect(String(chunk), "the Gemini worker started").toContain("ready");
  return child;
}
