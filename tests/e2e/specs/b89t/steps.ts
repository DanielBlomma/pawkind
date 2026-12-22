import { spawn } from "node:child_process";
import { once } from "node:events";

import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { texts } from "../b19/login";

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

/** From the own dashboard: New campaign and the 3 steps, up to the button "Save as draft". */
export async function toSave(page: Page) {
  const t = texts.en.NewCampaign;
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.title }).click();
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await main.getByRole("button", { name: t.continue }).click();
  await fillFacts(page, "en");
  await main.getByRole("button", { name: t.continue }).click();
  return main.getByRole("button", { name: t.save });
}
