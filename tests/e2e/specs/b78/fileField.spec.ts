import { expect } from "@playwright/test";

import { cutFileFields } from "../b51t/fileField";
import { test } from "../consoleErrors";
import { locales, saveSettings, settingModes } from "../pages";
import { setTheme } from "../themes";

// B-78 T5: the file input of the cream shelter pages shows "No file chosen" in full with Larger text, from 320 to 390
// CSS px, in each theme. The layout check (b51t) does not have the widths between 320 and 390.
for (const width of [320, 340, 360, 375, 390]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 800 } });
    for (const locale of locales) {
      for (const path of ["/shelters/new", "/campaigns/milo-vaccines/update"]) {
        test(`/${locale}${path} shows the full file input with Larger text`, async ({ page }) => {
          await saveSettings(page, settingModes[1].storage);
          await page.goto(`/${locale}${path}`);
          await expect(page.locator("main input[type=file]")).toBeVisible();
          for (const theme of ["default", "high-contrast"]) {
            await setTheme(page, theme);
            expect(await page.evaluate(cutFileFields), theme).toEqual([]);
          }
        });
      }
    }
  });
}
