import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { locales, pages, saveReceipt, saveSettings, settingModes } from "./pages";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const path of pages) {
      test(`/${locale}${path} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await saveReceipt(page);
        await page.goto(`/${locale}${path}`);
        // The receipt page shows its content after the browser reads the storage.
        await expect(page.locator("main h1")).toBeVisible();
        // The options of the theme select are the themes, so a new theme is tested without a change here.
        const select = page.getByRole("banner").getByRole("combobox");
        const themes = await select.locator("option").evaluateAll((options) =>
          options.map((option) => (option as HTMLOptionElement).value),
        );
        expect(themes.length).toBeGreaterThan(1);

        for (const theme of themes) {
          await select.selectOption(theme);
          const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
          const issues = results.violations
            .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
            .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
          expect(issues, `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}
