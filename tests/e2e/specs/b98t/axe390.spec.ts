import { expect } from "@playwright/test";

import { mainPages } from "../b98/mainPages";
import { seriousAxeTargets } from "../axeSteps";
import { test } from "../consoleErrors";
import { locales, saveSettings, settingModes } from "../pages";
import { setTheme, themes } from "../themes";

// B-98 criterion 6 at 390 CSS px (axe.spec.ts runs at the desktop width): no critical or serious axe issue on each
// main page, in each language, theme and setting mode.
test.use({ viewport: { width: 390, height: 844 } });

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const path of mainPages) {
      test(`at 390 CSS px, /${locale}${path} has no serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.goto(`/${locale}${path}`);
        await expect(page.locator("main h1")).toBeVisible();
        for (const theme of themes) {
          await setTheme(page, theme);
          expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}
