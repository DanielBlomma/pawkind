import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

import { prepare, prototypePages } from "./b16/prototypePages";
import { test } from "./consoleErrors";
import { locales, saveSettings, settingModes } from "./pages";
import { setTheme, themes } from "./themes";

// The not-found campaign page is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const path of prototypePages) {
      test(`/${locale}${path} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await prepare(page);
        await page.goto(`/${locale}${path}`);
        // The receipt page shows its content after the browser reads the storage.
        await expect(page.locator("main h1")).toBeVisible();
        // The themes of the design system, so a new theme is tested without a change here.
        for (const theme of themes) {
          await setTheme(page, theme);
          // The default scan has all rules: the WCAG 2.2 A and AA rules and the best practices (B-78).
          const results = await new AxeBuilder({ page }).analyze();
          const issues = results.violations
            .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
            .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
          expect(issues, `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}
