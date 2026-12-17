import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { knownCampaignPages } from "../knownCampaignPages";
import { locales } from "./steps";

// The pages that worked before the change still work.
for (const locale of locales) {
  for (const { path, h1 } of knownCampaignPages) {
    test(`/${locale}${path} of a known campaign still gives 200 and its page, also with the marker header`, async ({
      page,
    }) => {
      for (const headers of [{}, { "x-pawkind-campaign-not-found": "1" }] as Record<string, string>[]) {
        const response = await page.request.get(`/${locale}${path}`, { maxRedirects: 0, headers });
        expect(response.status(), JSON.stringify(headers)).toBe(200);
        const html = await response.text();
        expect(html).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
        expect(html).toContain(`<h1>${h1[locale]}</h1>`);
      }
      expect((await page.goto(`/${locale}${path}`))?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1[locale]);
    });
  }
}
