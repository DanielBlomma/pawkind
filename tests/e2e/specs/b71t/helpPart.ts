import { expect, type Page } from "@playwright/test";

import { type Locale, messages } from "../campaignText";
import { labelText } from "./model";

/** The help part of the label is visible, in simple words, with no horizontal scroll. */
export async function expectPart(page: Page, locale: Locale) {
  const help = messages(locale).Help;
  const title = page.getByRole("main").getByRole("heading", { level: 3, name: labelText(locale), exact: true });
  await expect(title).toBeVisible();
  const text = page.getByRole("main").getByText(help.labelTexts.needsExtraHelp, { exact: true });
  await expect(text).toBeVisible();
  expect(await text.evaluate((element) => element.previousElementSibling?.textContent)).toBe(labelText(locale));
  for (const sentence of help.labelTexts.needsExtraHelp.split(". ")) expect(sentence.split(" ").length, sentence).toBeLessThanOrEqual(20);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  return [title, text];
}
