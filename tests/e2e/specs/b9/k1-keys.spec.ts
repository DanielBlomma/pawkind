import { expect } from "@playwright/test";

import { amountStep, locales, review, rm, text } from "./data";
import { test } from "./fixture";
import { selectAndCorrect } from "./keys";
import { expectSummary, field, tabTo } from "./steps";

// K1: the full flow with the keyboard only.
for (const locale of locales) {
  const t = text[locale];

  test(`K1 /${locale} a donor selects, corrects, checks and changes the amount with the keyboard only`, async ({ page }) => {
    await selectAndCorrect(page, locale);

    await tabTo(page, page.getByRole("link", { name: t.back }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(amountStep(locale) + "?amount=30");
    await expect(page.getByRole("radio", { name: t.other })).toBeChecked();
    await expect(field(page, locale)).toHaveValue("30");
    await tabTo(page, page.getByRole("radio", { name: t.other }));
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("radio", { name: rm("100") })).toBeChecked();
    await tabTo(page, page.getByRole("button", { name: t.continue }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(review(locale, "?amount=100"));
    await expectSummary(page, locale, "100");

    await tabTo(page, page.getByRole("link", { name: t.change }));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("radio", { name: rm("100") })).toBeChecked();
  });
}
