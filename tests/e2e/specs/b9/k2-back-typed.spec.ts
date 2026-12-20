import { expect } from "@playwright/test";

import { backWays } from "./back";
import { amountStep, campaign, locales, review, text } from "./data";
import { test } from "./fixture";
import { expectSummary, field, typeOther } from "./steps";

// K2: Back keeps a typed amount.
for (const locale of locales) {
  const t = text[locale];
  for (const [way, goBack] of Object.entries(backWays)) {
    test(`K2 /${locale} ${way} keeps a typed amount, and the donor changes it`, async ({ page }) => {
      await page.goto(amountStep(locale, "bella-leg-surgery"));
      await typeOther(page, locale, "25.50");
      const bella = campaign("bella-leg-surgery");
      await expectSummary(page, locale, "25.50", bella);
      await goBack(page, locale);
      await expect(page).toHaveURL(amountStep(locale, "bella-leg-surgery") + "?amount=25.5");
      await expect(page.getByRole("radio", { name: t.other })).toBeChecked();
      await expect(field(page, locale)).toHaveValue("25.5");
      await field(page, locale).fill("40");
      await page.getByRole("button", { name: t.continue }).click();
      await expect(page).toHaveURL(review(locale, "?amount=40", "bella-leg-surgery"));
      await expectSummary(page, locale, "40", bella);
    });
  }
}
