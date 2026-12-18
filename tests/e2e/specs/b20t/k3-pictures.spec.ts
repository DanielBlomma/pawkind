import { expect } from "@playwright/test";

import { expectCampaignNotFound } from "../b44-tester/expectCampaignNotFound";
import { locales } from "../b44-tester/steps";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { hiddenCampaigns } from "../b20/hidden";

test.use({ document404: true });

// K3 pictures: the search for a hidden animal finds nothing, and its campaign page is "not found".
for (const locale of locales) {
  test(`/${locale}: the Draft and In review campaigns do not show`, async ({ page }) => {
    for (const { id, status, animal } of hiddenCampaigns) {
      await page.goto(`/${locale}`);
      await expect(page.locator(".browse-list > li")).toHaveCount(8);
      await page.getByRole("searchbox").fill(animal.name);
      await expect(page.locator(".browse-count")).toHaveText(locale === "en" ? "No campaigns found" : "Tiada kempen dijumpai");
      await proof(page, `k3-search-${status}-${locale}`);

      const response = await page.goto(`/${locale}/campaigns/${id}`);
      expect(response?.status()).toBe(404);
      await expectCampaignNotFound(page, locale);
      await proof(page, `k3-page-${status}-${locale}`);
    }
  });
}
