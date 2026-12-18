import { expect } from "@playwright/test";

import { expectCampaignNotFound } from "../b44-tester/expectCampaignNotFound";
import { locales } from "../b44-tester/steps";
import { test } from "../consoleErrors";
import { hiddenCampaigns } from "./hidden";

test.use({ document404: true });

for (const locale of locales) {
  for (const { id, status } of hiddenCampaigns) {
    test(`/${locale}/campaigns/${id} (${status}) is the campaign not-found page with status 404`, async ({ page }) => {
      const response = await page.goto(`/${locale}/campaigns/${id}`);
      expect(response?.status()).toBe(404);
      await expectCampaignNotFound(page, locale);
    });
  }
}
