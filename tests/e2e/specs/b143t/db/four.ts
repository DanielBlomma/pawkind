import { expect, request, type Page } from "@playwright/test";

import type { Account } from "../../b19/accounts";
import { api } from "../../b26/db/campaigns";
import { sessionOf } from "../../b26/db/tester/records";
import { newDraft, toReview } from "../../b139t/db/member";
import { threeCampaigns } from "../../b139t/db/publish";

/** Four campaigns of the shelter: published, in review, a Draft, and one that the moderator rejected. */
export async function fourCampaigns(page: Page, moderator: Account) {
  const rejected = await newDraft(page);
  await toReview(page);
  const own = await request.newContext();
  const headers = await sessionOf(moderator);
  const data = { reason: "The photo shows a different cat." };
  const answer = await own.post(`${api}/moderation/campaigns/${rejected}/reject`, { headers, data });
  expect(answer.status()).toBe(204);
  await own.dispose();
  return { ...(await threeCampaigns(page, moderator)), rejected };
}
