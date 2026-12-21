import { expect, type Page } from "@playwright/test";

import { amountStep, type Locale, review, rm, text } from "./data";
import { expectSummary, field, mainAlert, tabTo } from "./steps";

/** With the keyboard only: select an amount, type an invalid amount, correct it and go to the review page. */
export async function selectAndCorrect(page: Page, locale: Locale) {
  const t = text[locale];
  await page.goto(amountStep(locale));
  await tabTo(page, page.getByRole("radio").first());
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: rm("20") })).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: t.other })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(field(page, locale)).toBeFocused();
  await page.keyboard.type("abc");
  await page.keyboard.press("Enter");
  await expect(mainAlert(page)).toHaveText(t.format);
  await expect(field(page, locale)).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("30");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(review(locale, "?amount=30"));
  await expectSummary(page, locale, "30");
}
