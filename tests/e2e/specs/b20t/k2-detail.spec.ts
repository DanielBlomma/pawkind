import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { locales, messages } from "../b44-tester/steps";
import { apiURL, publishedSlugs } from "./api";

type Text = Record<string, string>;
type Detail = { name: Text; purpose: Text; story: Text; verification: Text; updates: { text: Text }[] };

// K2: each campaign page shows the texts of GET /campaigns/{id} of the API.
for (const locale of locales) {
  for (const slug of publishedSlugs) {
    test(`/${locale}/campaigns/${slug} shows the campaign of the API`, async ({ page, request }) => {
      const response = await request.get(`${apiURL}/campaigns/${slug}`);
      expect(response.status()).toBe(200);
      const campaign = (await response.json()) as Detail;

      await page.goto(`/${locale}/campaigns/${slug}`);
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(campaign.name[locale]);
      await expect(page).toHaveTitle(`${campaign.name[locale]} – ${messages[locale].Metadata.title}`);
      const texts = [campaign.purpose, campaign.story, campaign.verification, ...campaign.updates.map((u) => u.text)];
      for (const text of texts) await expect(main).toContainText(text[locale]);
      if (slug === "milo-vaccines") await proof(page, `k2-detail-${locale}`);
    });
  }
}
