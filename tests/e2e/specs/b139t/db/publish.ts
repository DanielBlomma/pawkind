import type { Page } from "@playwright/test";

import { complete, moderatorApproves } from "./complete";
import { newDraft, toReview } from "./member";

/** A new ms campaign of the shelter: sent to review in the editor, then approved by the moderator. Gives its id. */
export async function published(page: Page) {
  const id = await newDraft(page);
  await toReview(page);
  complete(id);
  await moderatorApproves(id);
  return id;
}

/** Three ms campaigns of the shelter: published, in review and a Draft. */
export async function threeCampaigns(page: Page) {
  const live = await published(page);
  const review = await newDraft(page);
  await toReview(page);
  return { live, review, draft: await newDraft(page) };
}
