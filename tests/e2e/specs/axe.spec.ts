import { expect } from "@playwright/test";

import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "./axeStates/scan";
import { prepare, prototypePages } from "./b16/prototypePages";
import { test } from "./consoleErrors";
import { locales, saveSettings, settingModes } from "./pages";

// The not-found campaign page is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

for (const width of widths) {
  for (const mode of settingModes) {
    for (const locale of locales) {
      for (const path of prototypePages) {
        test(`${width} px /${locale}${path} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
          await setWidth(page, width);
          await saveSettings(page, mode.storage);
          await prepare(page);
          await page.goto(`/${locale}${path}`);
          // The receipt page shows its content after the browser reads the storage.
          await expect(page.locator("main h1")).toBeVisible();
          // A late render of a page that still loads can lose the theme attribute.
          await page.waitForLoadState("networkidle");
          await expectNoSeriousIssueInEachTheme(page);
        });
      }
    }
  }
}
