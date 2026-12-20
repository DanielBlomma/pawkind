import { expect } from "@playwright/test";

import { amountStep, locales, review, text } from "./data";
import { test } from "./fixture";
import { expectSummary, field, mainAlert, typeOther } from "./steps";

// K1, the comma rules (Daniel, choice A): a comma between thousands is valid; a comma in another place gets its own error.
for (const locale of locales) {
  const t = text[locale];
  test(`K1 /${locale} a comma between thousands is valid, and a wrong comma says to use a full stop for cents`, async ({ page }) => {
    for (const [typed, query, shown] of [
      ["1,000", "1000", "1,000"],
      ["10,000", "10000", "10,000"],
      ["1,000.50", "1000.5", "1,000.50"],
      ["10,000.00", "10000", "10,000"],
    ] as const) {
      await page.goto(amountStep(locale));
      await typeOther(page, locale, typed);
      // The URL keeps a plain number, and the review page formats it.
      await expect(page, typed).toHaveURL(review(locale, `?amount=${query}`));
      await expectSummary(page, locale, shown);
    }

    for (const typed of ["25,50", "1,00", "10,00,0", "1,0000"]) {
      await page.goto(amountStep(locale));
      await typeOther(page, locale, typed);
      const alert = mainAlert(page);
      await expect(alert, typed).toHaveText(t.comma);
      await expect(alert.locator('svg[data-icon="danger"]')).toBeVisible();
      await expect(field(page, locale)).toBeFocused();
      await expect(field(page, locale)).toHaveAttribute("aria-invalid", "true");
      await expect(field(page, locale)).toHaveAccessibleDescription(`${t.comma} ${t.hint}`);
      await expect(page).toHaveURL(amountStep(locale));
    }

    await page.goto(amountStep(locale));
    await typeOther(page, locale, "10,000.01");
    await expect(mainAlert(page)).toHaveText(t.max);
    await field(page, locale).fill("10,000.001");
    await page.getByRole("button", { name: t.continue }).click();
    await expect(mainAlert(page)).toHaveText(t.format);
  });
}
