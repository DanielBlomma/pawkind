import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { apiList, pageSlugs } from "./api";
import { cases } from "./cases";

// K2: the browse page shows the campaigns of the API, in the seed sequence, for each search and filter.
for (const locale of locales) {
  for (const item of cases) {
    test(`/${locale} ${item.name}: the cards are the campaigns of the API`, async ({ page, request }) => {
      const { name, en, ms, ...params } = item;
      const expected = { en, ms }[locale];
      const fromApi = await apiList(request, { ...params, locale });
      expect(fromApi.map((campaign) => campaign.id)).toEqual(expected);

      await page.goto(`/${locale}`);
      await expect.poll(() => pageSlugs(page)).toHaveLength(8);
      const filters = page.locator(".browse-filters select");
      if (item.species) await filters.nth(0).selectOption(item.species);
      if (item.location) await filters.nth(1).selectOption(item.location);
      if (item.cause) await filters.nth(2).selectOption(item.cause);
      if (item.q) await page.getByRole("searchbox").fill(item.q);

      await expect.poll(() => pageSlugs(page)).toEqual(expected);
      const cards = page.locator(".browse-list > li");
      for (const [index, campaign] of fromApi.entries()) {
        const card = cards.nth(index);
        await expect(card.getByRole("heading", { level: 2 })).toHaveText(campaign.name[locale]);
        await expect(card).toContainText(campaign.purpose[locale]);
        await expect(card).toContainText(campaign.animal.name);
        await expect(card).toContainText(campaign.shelter.name);
      }
      if (expected.length === 0) await expect(page.locator(".browse-count")).toHaveText(/^(No|Tiada) /);
      await proof(page, `k2-${name}-${locale}`);
    });
  }
}
