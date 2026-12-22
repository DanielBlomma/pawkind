import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { apiList, pageSlugs } from "./api";
import { chip } from "../b7/steps";
import { cases } from "./cases";
import { messages } from "../campaignText";
import { seeAllCards } from "../seeAll";

// K2: the browse page shows the campaigns of the API, in the seed sequence, for each type-of-help chip.
for (const locale of locales) {
  for (const item of cases) {
    test(`/${locale} ${item.name}: the cards are the campaigns of the API`, async ({ page, request }) => {
      const { name, en, ms, ...params } = item;
      const expected = { en, ms }[locale];
      const fromApi = await apiList(request, { ...params, locale });
      expect(fromApi.map((campaign) => campaign.id)).toEqual(expected);

      await page.goto(`/${locale}`);
      await seeAllCards(page);
      await expect.poll(() => pageSlugs(page)).toHaveLength(8);
      if (item.cause) await chip(page, locale, item.cause).click();

      await expect.poll(() => pageSlugs(page)).toEqual(expected);
      const cards = page.locator(".browse-list > li");
      for (const [index, campaign] of fromApi.entries()) {
        const card = cards.nth(index);
        await expect(card.getByRole("heading", { level: 3 })).toHaveText(campaign.name[locale]);
        await expect(card).toContainText(campaign.purpose[locale]);
        // The card shows the place of the shelter, as the artifact does (B-96).
        await expect(card).toContainText(messages(locale).Locations[campaign.shelter.location]);
      }
      await proof(page, `k2-${name}-${locale}`);
    });
  }
}
