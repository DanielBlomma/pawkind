import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { apiList, pageSlugs } from "./api";
import { chip } from "../b7/steps";
import { cases } from "./cases";

// K2: the browse page shows the campaigns of the API, in the seed sequence, for each type-of-help chip.
for (const locale of locales) {
  for (const item of cases) {
    test(`/${locale} ${item.name}: the cards are the campaigns of the API`, async ({ page, request }) => {
      const { name, en, ms, ...params } = item;
      const expected = { en, ms }[locale];
      const fromApi = await apiList(request, { ...params, locale });
      expect(fromApi.map((campaign) => campaign.id)).toEqual(expected);

      await page.goto(`/${locale}`);
      await expect.poll(() => pageSlugs(page)).toHaveLength(8);
      if (item.cause) await chip(page, locale, item.cause).click();

      await expect.poll(() => pageSlugs(page)).toEqual(expected);
      const cards = page.locator(".browse-list > li");
      for (const [index, campaign] of fromApi.entries()) {
        const card = cards.nth(index);
        await expect(card.getByRole("heading", { level: 2 })).toHaveText(campaign.name[locale]);
        await expect(card).toContainText(campaign.purpose[locale]);
        await expect(card).toContainText(campaign.animal.name);
        await expect(card).toContainText(campaign.shelter.name);
      }
      await proof(page, `k2-${name}-${locale}`);
    });
  }
}
