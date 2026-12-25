import { expect, request, type Page } from "@playwright/test";

import type { Account } from "../../b19/accounts";
import { api } from "../../b26/db/campaigns";
import { sessionOf } from "../../b26/db/tester/records";
import { translationJob } from "../../b66/db";
import { newDraft, toReview } from "./member";

/** The moderator of the test approves the campaign in review with the API of the review queue: it is published. */
export async function moderatorApproves(slug: string, moderator: Account) {
  const own = await request.newContext();
  const headers = await sessionOf(moderator);
  const answer = await own.post(`${api}/moderation/campaigns/${slug}/approve`, { headers, data: { cause: "medical" } });
  expect(answer.status()).toBe(204);
  await own.dispose();
}

/** A new ms campaign of the shelter: sent to review, its translation ended, then approved by the moderator. Gives its id. */
export async function published(page: Page, moderator: Account, file?: Parameters<typeof newDraft>[1]) {
  const id = await newDraft(page, file);
  await toReview(page);
  // The e2e worker has no model key, so the translation fails at once and the campaign keeps its ms text (B-66).
  await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", "unavailable"]]);
  await moderatorApproves(id, moderator);
  return id;
}

/** Three ms campaigns of the shelter: published, in review and a Draft. */
export async function threeCampaigns(page: Page, moderator: Account) {
  const live = await published(page, moderator);
  const review = await newDraft(page);
  await toReview(page);
  return { live, review, draft: await newDraft(page) };
}
