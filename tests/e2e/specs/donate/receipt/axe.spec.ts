import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { saveSettings, settingModes } from "../../pages";
import { referenceOf } from "./helpers";

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// pages.ts checks a stored receipt. This checks a receipt that the flow made, with Follow pressed, in each theme and setting mode.
for (const mode of settingModes) {
  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} receipt after Confirm has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
      await page.locator("main button").click();
      await referenceOf(page);
      await expect(page.locator(".donate-summary")).toBeVisible();
      // pages.ts checks the Follow button not pressed. This checks it pressed, with its status text.
      await page.locator(".donate-follow button").click();
      await expect(page.locator(".donate-follow button")).toHaveAttribute("aria-pressed", "true");
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
      expect(themes.length).toBeGreaterThan(1);
      for (const theme of themes) {
        await select.selectOption(theme);
        const results = await new AxeBuilder({ page }).withTags(tags).analyze();
        const issues = results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious");
        expect(issues.map((violation) => violation.id), `theme ${theme}`).toEqual([]);
      }
    });
  }
}
