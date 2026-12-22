import { expect } from "@playwright/test";

import { expectCampaignNotFound } from "../b44-tester/expectCampaignNotFound";
import { locales } from "../b44-tester/steps";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { hiddenCampaigns } from "../b20/hidden";
import { seeAllCards } from "../seeAll";

test.use({ document404: true });

// K3 pictures: the list of Discover does not show a hidden animal, and its campaign page is "not found".
for (const locale of locales) {
  test(`/${locale}: the Draft and In review campaigns do not show`, async ({ page }) => {
    for (const { id, status, animal } of hiddenCampaigns) {
      await page.goto(`/${locale}`);
      await seeAllCards(page);
      await expect(page.locator(".browse-list > li")).toHaveCount(8);
      await expect(page.locator(".browse-list")).not.toContainText(animal.name);
      await proof(page, `k3-list-${status}-${locale}`);

      const response = await page.goto(`/${locale}/campaigns/${id}`);
      expect(response?.status()).toBe(404);
      await expectCampaignNotFound(page, locale);
      await proof(page, `k3-page-${status}-${locale}`);
    }
  });
}
