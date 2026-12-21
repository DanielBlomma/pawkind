import { expect } from "@playwright/test";

import { smallTargets } from "../b51t/targets";
import { mainPages } from "../b98/mainPages";
import { test } from "../consoleErrors";
import { locales, saveSettings, settingModes } from "../pages";
import { sharedTargets } from "./sharedTargets";

// B-92 T2 and B-98 criterion 3: each header and footer link is a 44x44 target, and two targets never share an area,
// also when the links wrap (320 CSS px with Larger text). A shared area sends a click to the wrong link.
for (const mode of settingModes) {
  for (const locale of locales) {
    for (const width of [1280, 390, 320]) {
      test(`at ${width} CSS px (${mode.name}), no two shell targets overlap on each main page in ${locale}`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 900 });
        for (const path of mainPages) {
          await page.goto(`/${locale}${path}`);
          await page.evaluate(() => document.fonts.ready);
          expect(await page.evaluate(sharedTargets), `/${locale}${path}`).toEqual([]);
          expect(await page.evaluate(smallTargets, "header, footer"), `/${locale}${path}`).toEqual([]);
        }
      });
    }
  }
}
