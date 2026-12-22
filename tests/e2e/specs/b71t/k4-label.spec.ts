import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { card, labelGroups, labelText, locales, modelApp, widths } from "./model";
import { picture } from "./picture";
import { seeAllCards } from "../seeAll";

// K4 (B-71): a campaign with a high predicted wait shows "Needs extra help" as text in en and ms. The other cards
// have no label, and with no model no card has it.
for (const locale of locales) {
  for (const width of widths) {
    test(`K4 /${locale} at ${width}: only the cards with a high predicted wait show the label as text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const { labelled, other } = await labelGroups(locale);
      await page.goto(`${modelApp}/${locale}`);
      await seeAllCards(page);
      await expect(page.locator(".browse-list > li")).toHaveCount(labelled.length + other.length);
      for (const { id } of labelled) {
        await expect(card(page, id).getByText(labelText(locale), { exact: true })).toBeVisible();
      }
      for (const { id } of other) {
        await expect(card(page, id)).toHaveCount(1);
        await expect(card(page, id).getByText(labelText(locale))).toHaveCount(0);
      }
      await card(page, labelled[0].id).scrollIntoViewIfNeeded();
      await picture(page, `k4-${locale === "en" ? "" : "ms-"}${width}`);
    });
  }

  test(`K4 /${locale}: with no model, no Discover card has the label`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await seeAllCards(page);
    await expect(page.locator(".browse-list > li")).toHaveCount(8);
    await expect(page.getByText(labelText(locale))).toHaveCount(0);
  });
}
