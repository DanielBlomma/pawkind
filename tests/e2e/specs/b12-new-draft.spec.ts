import { expect } from "@playwright/test";

import { backKeepsData } from "./b12-new-back";
import { factErrors } from "./b12-new-facts";
import { pngPhoto } from "./b12-new-helpers";
import { targetLimits } from "./b12-new-limits";
import { locales, newCampaign } from "./b12-new-page";
import { photoErrors } from "./b12-new-photo";
import { draftOnDashboard, reviewAndSave } from "./b12-new-review";
import { test } from "./consoleErrors";

/**
 * The acceptance tests of the 3-step campaign creation (B-12, criteria 2, 3 and 4, criterion 5 for the steps,
 * and criterion 1 for a new Draft).
 */

for (const locale of locales) {
  test(`${locale}: New campaign makes a Draft in 3 steps, Back keeps the data, and errors show at the fields`, async ({ page }) => {
    const form = newCampaign(page, locale);
    const photo = await pngPhoto(page);
    await page.goto(`/${locale}/shelters/demo`);
    await page.getByRole("link", { name: form.t.title }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/new`);
    await photoErrors(form, photo);
    await factErrors(form);
    await targetLimits(form);
    await backKeepsData(form);
    await reviewAndSave(form);
    await draftOnDashboard(form);
  });
}
