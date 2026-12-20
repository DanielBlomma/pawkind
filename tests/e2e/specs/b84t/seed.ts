import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

import type { Loc } from "../b19/login";
import { dropCampaign, makeCampaign } from "../b26/db/campaigns";

const apiDir = new URL("../../../../services/api", import.meta.url).pathname;
const script = new URL("./records.py", import.meta.url).pathname;
function run(command: "seed" | "drop", input: object) {
  const env = { ...process.env, PYTHONPATH: apiDir };
  execFileSync("uv", ["run", "python", script, command], { cwd: apiDir, env, input: JSON.stringify(input), stdio: "pipe" });
}

/** 15:59 UTC (the same day), 16:00 UTC (the next day) and 23:59 UTC on 31 December (the next year), oldest first. */
export const times = ["2026-12-19T15:59:00Z", "2026-12-19T16:00:00Z", "2026-12-31T23:59:00Z"];
/** The day in Malaysia (UTC+8) of each time, as the pages must show it. Not computed with the code of the app. */
export const days: Record<Loc, string[]> = {
  en: ["19 December 2026", "20 December 2026", "1 January 2027"],
  ms: ["19 Disember 2026", "20 Disember 2026", "1 Januari 2027"],
};
/** The clock time in Malaysia of each time. */
export const clocks = ["23:59", "00:00", "07:59"];

/**
 * A reported campaign and 3 shelters that wait for review, with evidence, reports, sign-ups and audit events at
 * the 3 times (records.py). The moderator (email) is the actor of the audit events. Call drop at the end.
 */
export function seed(moderator: string) {
  const tag = randomUUID().slice(0, 8);
  const campaign = makeCampaign("published");
  const shelters = times.map((_, i) => ({ slug: `e2e-b84-${tag}-${i}`, name: `B84 sign-up ${i} ${tag}` }));
  run("seed", { slug: campaign.slug, moderator, tag, times, shelters });
  const name = (locale: Loc) => (locale === "ms" ? `${campaign.name} (ms)` : campaign.name);
  const drop = () => {
    run("drop", { tag });
    dropCampaign(campaign.slug);
  };
  return { slug: campaign.slug, name, shelters, drop };
}
