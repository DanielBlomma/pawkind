import { expect } from "@playwright/test";

import { amountStep, locales, review, rm, text } from "./data";
import { test } from "./fixture";
import { expectSummary, field } from "./steps";

// K1: a preset amount or a typed amount goes to the review page.
for (const locale of locales) {
  const t = text[locale];

  test(`K1 /${locale} no amount is selected at the start, and each preset amount goes to the review page`, async ({ page }) => {
    for (const amount of ["20", "50", "100"]) {
      await page.goto(amountStep(locale));
      await expect(page.getByRole("group", { name: t.legend }).getByRole("radio")).toHaveCount(4);
      await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
      await expect(field(page, locale)).toHaveCount(0);
      await page.getByRole("radio", { name: rm(amount) }).check();
      await page.getByRole("button", { name: t.continue }).click();
      await expect(page).toHaveURL(review(locale, `?amount=${amount}`));
      await expectSummary(page, locale, amount);
    }
  });

  for (const [typed, query, shown] of [
    ["25.50", "25.5", "25.50"],
    ["5", "5", "5"],
    ["10000", "10000", "10,000"],
    ["RM 25", "25", "25"],
    [" 20 ", "20", "20"],
  ] as const) {
    test(`K1 /${locale} the typed amount "${typed}" goes to the review page as ${rm(shown)}`, async ({ page }) => {
      await page.goto(amountStep(locale));
      await page.getByRole("radio", { name: t.other }).check();
      await expect(field(page, locale)).toHaveAccessibleDescription(t.hint);
      await field(page, locale).fill(typed);
      await page.getByRole("button", { name: t.continue }).click();
      await expect(page).toHaveURL(review(locale, `?amount=${query}`));
      await expectSummary(page, locale, shown);
    });
  }
}
