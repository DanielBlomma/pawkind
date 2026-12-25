import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { approvedShelter, saveInApi } from "../b22/steps";
import { test } from "../consoleErrors";

// The words of the old intro (B-22): the shelter approves its campaign.
const approves = { en: "before you approve it", ms: "sebelum anda meluluskannya" };

/** B-66 (#3242): the shelter sends the campaign and the moderator approves it, so the editor does not say "you approve". */
for (const locale of locales) {
  test(`${locale}: the editor of an own campaign does not tell the shelter that it approves`, async ({ page }) => {
    await approvedShelter(page, locale);
    await saveInApi(page, locale);
    await expect(page.getByRole("main").getByText(texts[locale].DraftEditor.languageHint.split("{")[0])).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(approves[locale]);
  });
}
