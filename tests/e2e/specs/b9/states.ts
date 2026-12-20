import { expect, type Page } from "@playwright/test";

import { amountStep, type Locale, review, text } from "./data";
import { expectSummary, mainAlert, typeOther } from "./steps";

/** The states of the flow that K5 checks with axe. */
export const states: Record<string, (page: Page, locale: Locale) => Promise<void>> = {
  "the amount step": async (page, locale) => {
    await page.goto(amountStep(locale));
    await expect(page.getByRole("group", { name: text[locale].legend }).getByRole("radio")).toHaveCount(4);
  },
  "the amount step with Another amount": async (page, locale) => {
    await page.goto(amountStep(locale));
    await page.getByRole("radio", { name: text[locale].other }).check();
  },
  "the amount step with an amount error": async (page, locale) => {
    await page.goto(amountStep(locale));
    await typeOther(page, locale, "abc");
    await expect(mainAlert(page)).toHaveText(text[locale].format);
  },
  "the amount step with no choice": async (page, locale) => {
    await page.goto(amountStep(locale));
    await page.getByRole("button", { name: text[locale].continue }).click();
    await expect(mainAlert(page)).toHaveText(text[locale].choose);
  },
  "the review page": async (page, locale) => {
    await page.goto(review(locale, "?amount=25.5"));
    await expectSummary(page, locale, "25.50");
  },
};
