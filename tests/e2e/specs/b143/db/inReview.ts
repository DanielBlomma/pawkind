import { expect, type Page } from "@playwright/test";

import { toReview } from "../../b139t/db/member";
import { translationJob } from "../../b66/db";

/** Sends the open draft to the moderator and waits for the end of its translation, which fails without a model key. */
export async function inReview(page: Page, id: string) {
  await toReview(page);
  await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", "unavailable"]]);
}
