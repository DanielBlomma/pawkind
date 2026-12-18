import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

import { prepare, prototypePages } from "./b16/prototypePages";
import { test } from "./consoleErrors";
import { locales, saveSettings, settingModes } from "./pages";

// The not-found campaign page is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const path of prototypePages) {
      test(`/${locale}${path} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await prepare(page);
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
