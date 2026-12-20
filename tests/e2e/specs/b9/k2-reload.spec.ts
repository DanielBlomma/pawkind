import { expect } from "@playwright/test";

import { amountStep, locales, review, text } from "./data";
import { test } from "./fixture";
import { expectSummary, field, typeOther } from "./steps";

// K2: a reload keeps the amount.
for (const locale of locales) {
  const t = text[locale];
  test(`K2 /${locale} a reload of the review page and of the amount step keeps the amount`, async ({ page }) => {
    await page.goto(amountStep(locale));
    await typeOther(page, locale, "77");
    await expect(page).toHaveURL(review(locale, "?amount=77"));
    await page.reload();
    await expectSummary(page, locale, "77");
    await page.goBack();
    await expect(field(page, locale)).toHaveValue("77");
    await page.reload();
    await expect(page.getByRole("radio", { name: t.other })).toBeChecked();
    await expect(field(page, locale)).toHaveValue("77");
  });
}
