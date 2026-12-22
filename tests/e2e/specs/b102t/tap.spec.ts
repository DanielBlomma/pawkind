import { expect } from "@playwright/test";

import { shellModes } from "../b98t/shellModes";
import { test } from "../consoleErrors";
import { locales, saveSettings } from "../pages";
import { coveredPoints, notAccepted } from "./coveredPoints";

// B-102 criterion 5 with a touch screen: each header and footer link gets the tap in the middle and 1 CSS px inside
// each edge of its target, so no other part covers it (only the EN edge of #3136 is accepted). b98t/shell.spec.ts
// measures the 44 x 44 CSS px size.
test.use({ hasTouch: true });

for (const width of [1280, 390, 320]) {
  for (const mode of shellModes) {
    for (const locale of locales) {
      test(`at ${width} CSS px (${mode.name}) in ${locale}, each header and footer link gets a tap`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/help`);
        await page.evaluate(() => document.fonts.ready);
        expect(await page.locator("header a, footer a").count()).toBe(11);
        expect(notAccepted(await page.evaluate(coveredPoints))).toEqual([]);
      });
    }
  }
}
