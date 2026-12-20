import { expect, type Page } from "@playwright/test";

import { type Locale, messages } from "../campaignText";
import { test } from "../consoleErrors";
import { saveSettings } from "../pages";
import { labelText, locales, widths } from "./model";
import { picture } from "./picture";

// K5 (B-71): the help page explains the label in simple words (en, ms).
async function expectPart(page: Page, locale: Locale) {
  const help = messages(locale).Help;
  const title = page.getByRole("main").getByRole("heading", { level: 2, name: help.extraHelpTitle, exact: true });
  await expect(title).toBeVisible();
  expect(help.extraHelpTitle).toContain(labelText(locale));
  const text = page.getByRole("main").getByText(help.extraHelpText, { exact: true });
  await expect(text).toBeVisible();
  expect(await text.evaluate((element) => element.previousElementSibling?.textContent)).toBe(help.extraHelpTitle);
  for (const sentence of help.extraHelpText.split(". ")) expect(sentence.split(" ").length, sentence).toBeLessThanOrEqual(20);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  return title;
}

for (const locale of locales) {
  for (const width of widths) {
    test(`K5 /${locale}/help at ${width}: a part explains the label in simple words`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/help`);
      await (await expectPart(page, locale)).scrollIntoViewIfNeeded();
      await picture(page, `k5-${locale === "en" ? "" : "ms-"}${width}`);
    });
  }

  test(`K5 /${locale}/help at 320 px with Larger text: the part is fully visible`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await saveSettings(page, { "pawkind-text-size": "large" });
    await page.goto(`/${locale}/help`);
    await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");
    await expectPart(page, locale);
  });
}
