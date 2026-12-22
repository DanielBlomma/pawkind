import { expect } from "@playwright/test";

import { amountStep, locales, text } from "./data";
import { test } from "./fixture";
import { field, mainAlert } from "./steps";

// K1: an invalid amount shows a clear error that a screen reader announces.
for (const locale of locales) {
  const t = text[locale];
  for (const [typed, error] of [
    ["", "required"],
    ["0", "min"],
    ["4.99", "min"],
    ["-5", "format"],
    ["abc", "format"],
    ["25.555", "format"],
    ["1e3", "format"],
    ["10000.01", "max"],
    ["99999999999999999999", "max"],
  ] as const) {
    test(`K1 /${locale} the typed amount "${typed}" shows the ${error} error as an alert on the field`, async ({ page }) => {
      await page.goto(amountStep(locale));
      await page.getByRole("radio", { name: t.other }).check();
      // No alert before the submit: the alert comes into the page with the error, so a screen reader says it.
      await expect(mainAlert(page)).toHaveCount(0);
      await field(page, locale).fill(typed);
      await page.getByRole("button", { name: t.continue }).click();
      await expect(mainAlert(page)).toHaveText(t[error]);
      await expect(mainAlert(page).locator('svg[data-icon="danger"]')).toBeVisible();
      await expect(mainAlert(page)).toBeVisible();
      await expect(field(page, locale)).toBeFocused();
      await expect(field(page, locale)).toHaveAttribute("aria-invalid", "true");
      await expect(field(page, locale)).toHaveAccessibleDescription(`${t[error]} ${t.hint}`);
      await expect(field(page, locale)).toHaveValue(typed);
      await expect(page).toHaveURL(amountStep(locale));
    });
  }
}
