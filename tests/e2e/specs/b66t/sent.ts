import { expect, type Browser } from "@playwright/test";

import { call } from "../b22t/api";
import { stored } from "../b22t/db";
import { translationJob } from "../b66/db";
import { moderator } from "../b83t/queue";

/** The ids of the campaigns in the review queue of a new moderator (GET /moderation/queue). */
export async function queueIds(browser: Browser) {
  const mod = await moderator(browser, "en");
  const { status, body } = await call(mod.cookie, "/moderation/queue");
  expect(status).toBe(200);
  await mod.page.context().close();
  return body.campaigns.map((campaign: { id: string }) => campaign.id) as string[];
}

/** Nothing went to the moderator: the campaign is a draft, and it has no translation job. */
export function notSent(id: string) {
  expect(stored(id).status).toBe("draft");
  expect(translationJob(id)).toEqual([]);
}
