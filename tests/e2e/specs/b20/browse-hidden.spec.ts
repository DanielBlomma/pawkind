import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales } from "../b44-tester/steps";
import { hiddenCampaigns, unpublishedSeedIds } from "./hidden";

test("the API seed has the Draft and the In review campaign of the dashboard, and they are not published", () => {
  expect(hiddenCampaigns.map((campaign) => campaign.status)).toEqual(["draft", "inReview"]);
  expect(unpublishedSeedIds()).toEqual(hiddenCampaigns.map((campaign) => campaign.id));
});

const none = { en: "No campaigns found", ms: "Tiada kempen dijumpai" };

for (const locale of locales) {
  test(`/${locale} and its search do not show the Draft and In review campaigns`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const status = page.locator(".browse-count");
    await expect(status).toHaveText(/^[1-9]\d* /);
    await expect(page.locator(".browse-list > li")).not.toHaveCount(0);
    const allText = await status.textContent();
    for (const campaign of hiddenCampaigns) await expect(page.getByText(campaign.name[locale])).toHaveCount(0);

    const search = page.getByRole("searchbox");
    for (const campaign of hiddenCampaigns) {
      for (const term of [campaign.animal.name, campaign.name[locale]]) {
        await search.fill(term);
        await expect(status).toHaveText(none[locale]);
        await expect(page.locator(".browse-list > li")).toHaveCount(0);
        // Back to the full list, so the next search must change the count again.
        await search.fill("");
        await expect(status).toHaveText(allText ?? "");
      }
    }
  });
}
