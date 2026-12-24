import { expect, type Page } from "@playwright/test";

import { sql } from "../../b28/db";
import { newDraft, toReview } from "./member";

/**
 * The moderator decision for a campaign in review, as the database keeps it. The review queue cannot approve a campaign
 * of a member yet: it has its text in one language, no type of help, no place and no picture, so POST .../approve gives
 * 409 "The campaign is not complete" until B-66 (translation) and #3244. The API tests of B-139 also set the status.
 */
export function setPublished(slug: string) {
  const rows = sql(`UPDATE campaigns SET status = 'published' WHERE slug = :slug AND status = 'in_review' RETURNING slug`, { slug });
  expect(rows).toEqual([[slug]]);
}

/** A new ms campaign of the shelter, sent to review in the editor and then published. Gives its id. */
export async function published(page: Page) {
  const id = await newDraft(page);
  await toReview(page);
  setPublished(id);
  return id;
}

/** Three ms campaigns of the shelter: published, in review and a Draft. */
export async function threeCampaigns(page: Page) {
  const live = await published(page);
  const review = await newDraft(page);
  await toReview(page);
  return { live, review, draft: await newDraft(page) };
}
