import { expect } from "@playwright/test";

import { backWays } from "./back";
import { amountStep, locales, review, rm, text } from "./data";
import { test } from "./fixture";
import { expectSummary } from "./steps";

// K2: Back keeps a preset amount.
for (const locale of locales) {
  const t = text[locale];
  for (const [way, goBack] of Object.entries(backWays)) {
    test(`K2 /${locale} ${way} keeps a preset amount, and the donor changes it`, async ({ page }) => {
      await page.goto(amountStep(locale));
      await page.getByRole("radio", { name: rm("50") }).check();
      await page.getByRole("button", { name: t.continue }).click();
      await expectSummary(page, locale, "50");
      await goBack(page, locale);
      await expect(page).toHaveURL(amountStep(locale) + "?amount=50");
      await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();
      await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
      await page.getByRole("radio", { name: rm("100") }).check();
      await page.getByRole("button", { name: t.continue }).click();
      await expect(page).toHaveURL(review(locale, "?amount=100"));
      await expectSummary(page, locale, "100");
    });
  }
}
