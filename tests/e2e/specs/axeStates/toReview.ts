import { expect, type Page } from "@playwright/test";

import { sendFacts } from "./newCampaignSteps";
import type { Texts } from "./state";

/** Step 3 of a demo campaign. The draft is saved. */
export async function toReview(page: Page, t: Texts) {
  await sendFacts(page, t);
  await expect(page.getByRole("main").getByText(t.DraftEditor.saveStatus.saved)).toBeVisible();
}
