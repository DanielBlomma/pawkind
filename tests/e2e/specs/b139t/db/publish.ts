import type { Page } from "@playwright/test";

import type { Account } from "../../b19/accounts";
import { complete, moderatorApproves } from "./complete";
import { newDraft, toReview } from "./member";

/** A new ms campaign of the shelter: sent to review in the editor, then approved by the moderator. Gives its id. */
export async function published(page: Page, moderator: Account) {
  const id = await newDraft(page);
  await toReview(page);
  complete(id);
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
