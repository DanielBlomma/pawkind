import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

import type { APIRequestContext } from "@playwright/test";

const apiDir = new URL("../../../../../services/api", import.meta.url).pathname;
const script = new URL("./campaigns.py", import.meta.url).pathname;

/** Runs campaigns.py with the app of the API (PYTHONPATH) and the input as JSON on stdin. */
function run(command: "make" | "drop", input: object) {
  const env = { ...process.env, PYTHONPATH: apiDir };
  execFileSync("uv", ["run", "python", script, command], { cwd: apiDir, env, input: JSON.stringify(input), stdio: "pipe" });
}

/**
 * A new campaign in the API database: "in_review", or "published" for a report. Give it to dropCampaign at the end.
 * extra: the English story and the photo hash (B-33).
 */
export function makeCampaign(status: "in_review" | "published", extra: { story?: string; photo?: string } = {}) {
  const end = randomUUID().slice(0, 8);
  const campaign = { slug: `e2e-b26-${end}`, name: `Eye check for Tompok ${end}`, status };
  run("make", { ...campaign, ...extra });
  return campaign;
}

/** Removes the test campaign and its animal, evidence, reports, audit events and reasons. */
export function dropCampaign(slug: string) {
  run("drop", { slug });
}

/** The API of the e2e run (playwright.config.ts). */
export const api = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

/** A report of a user with POST /campaigns/{id}/reports, without login. Gives the HTTP status. */
export async function reportCampaign(request: APIRequestContext, slug: string, data: object) {
  return (await request.post(`${api}/campaigns/${slug}/reports`, { data })).status();
}
