import { expect, type Locator, type Page } from "@playwright/test";

import { type Locale, milo, rm, text } from "./data";

export const field = (page: Page, locale: Locale) => page.getByRole("textbox", { name: text[locale].field });
export const mainAlert = (page: Page) => page.getByRole("main").getByRole("alert");

/** The dd values of the review summary: the amount, the Change link, the campaign and the shelter. */
export async function expectSummary(page: Page, locale: Locale, amount: string, view = milo) {
  const summary = page.getByRole("main").locator("dl");
  await expect(summary.getByRole("term")).toHaveText([...text[locale].terms]);
  await expect(summary.getByRole("definition")).toHaveText([rm(amount), text[locale].change, view.campaign.name[locale], view.shelter.name]);
}

export async function typeOther(page: Page, locale: Locale, value: string) {
  await page.getByRole("radio", { name: text[locale].other }).check();
  await field(page, locale).fill(value);
  await page.getByRole("button", { name: text[locale].continue }).click();
}

/** Presses Tab until the element has the focus (at most 40 times). The test uses only the keyboard. */
export async function tabTo(page: Page, target: Locator, key = "Tab") {
  for (let i = 0; i < 40 && !(await target.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press(key);
  await expect(target).toBeFocused();
}
