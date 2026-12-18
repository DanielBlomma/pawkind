import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { test } from "../../consoleErrors";
import { saveSettings, settingModes } from "../../pages";
import { confirm20, text, type Locale } from "./helpers";

// axe: the receipt, the not-found receipt and the sponsor page.
const targets = [
  { name: "receipt after Confirm", h1: "receiptTitle", open: (page: Page, l: Locale) => confirm20(page, l) },
  { name: "not-found receipt", h1: "notFound", open: (page: Page, l: Locale) => page.goto(`/${l}/campaigns/milo-vaccines/donate/receipt?ref=SIM-AAAA-AAAA`) },
  { name: "sponsor page", h1: "sponsorTitle", open: (page: Page, l: Locale) => page.goto(`/${l}/campaigns/milo-vaccines/sponsor`) },
] as const;
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const mode of settingModes) {
  for (const locale of ["en", "ms"] as const) {
    for (const target of targets) {
      test(`/${locale} ${target.name} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await target.open(page, locale);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(text[locale][target.h1]);

        const select = page.getByRole("banner").getByRole("combobox");
        const themes = await select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
        expect(themes.length).toBeGreaterThan(1);
        for (const theme of themes) {
          await select.selectOption(theme);
          const results = await new AxeBuilder({ page }).withTags(tags).analyze();
          const issues = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
          expect(issues.map((v) => v.id), `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}
