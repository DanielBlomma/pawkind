import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales } from "../b44-tester/steps";
import { hiddenCampaigns, unpublishedSeedIds } from "./hidden";
import { seeAllCards } from "../seeAll";

test("the API seed has the Draft and the In review campaign of the dashboard, and they are not published", () => {
  expect(hiddenCampaigns.map((campaign) => campaign.status)).toEqual(["draft", "inReview"]);
  expect(unpublishedSeedIds()).toEqual(hiddenCampaigns.map((campaign) => campaign.id));
});

for (const locale of locales) {
  test(`/${locale} and each type-of-help chip do not show the Draft and In review campaigns`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const status = page.locator(".browse-count");
    const list = page.locator(".browse-list");
    await expect(status).toHaveText(/^[1-9]\d* /);
    await expect(list.locator("> li")).not.toHaveCount(0);
    const chips = page.locator(".browse-chips button");
    await expect(chips).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      await chips.nth(i).click();
      await expect(chips.nth(i)).toHaveAttribute("aria-pressed", "true");
      // The count names the selected type of help (B-96), so the list is the list of this chip.
      const label = (await chips.nth(i).innerText()).replace("✓", "").trim();
      await expect(status).toHaveText(i === 0 ? /^[1-9]\d* \D+$/ : new RegExp(`^[1-9]\\d* .* ${label}$`));
      // Discover shows the first 4 cards; the check is on the full list.
      await seeAllCards(page);
      for (const campaign of hiddenCampaigns) {
        await expect(list).not.toContainText(campaign.animal.name);
        await expect(list).not.toContainText(campaign.name[locale]);
      }
    }
  });
}
