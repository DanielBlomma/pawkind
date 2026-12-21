import { expect } from "@playwright/test";

import { amountStep, locales, review, rm, text } from "./data";
import { test } from "./fixture";
import { expectSummary, field, mainAlert, typeOther } from "./steps";

// K1: no choice and a correction.
for (const locale of locales) {
  const t = text[locale];

  test(`K1 /${locale} without a choice, an alert on the group shows and the focus goes to the first amount`, async ({ page }) => {
    await page.goto(amountStep(locale));
    await expect(mainAlert(page)).toHaveCount(0);
    await page.getByRole("button", { name: t.continue }).click();
    await expect(mainAlert(page)).toHaveText(t.choose);
    await expect(page.getByRole("group", { name: t.legend })).toHaveAccessibleDescription(t.choose);
    await expect(page.getByRole("radio", { name: rm("20") })).toBeFocused();
    await expect(page).toHaveURL(amountStep(locale));
  });

  test(`K1 /${locale} a correction removes the error, and a new invalid amount shows its own error`, async ({ page }) => {
    await page.goto(amountStep(locale));
    await typeOther(page, locale, "abc");
    await expect(mainAlert(page)).toHaveText(t.format);
    await field(page, locale).fill("1");
    await expect(mainAlert(page)).toHaveCount(0);
    await expect(field(page, locale)).not.toHaveAttribute("aria-invalid", "true");
    await page.getByRole("button", { name: t.continue }).click();
    await expect(mainAlert(page)).toHaveText(t.min);
    await field(page, locale).fill("30");
    await page.getByRole("button", { name: t.continue }).click();
    await expect(page).toHaveURL(review(locale, "?amount=30"));
    await expectSummary(page, locale, "30");
  });
}
