import { expect, test } from "@playwright/test";

import { saveSettings, settingModes } from "./pages";
import { locales } from "./b14u";
import { eachState } from "./b14u-steps";

// B-14: the update pages work from 320 CSS px with no horizontal scroll, and the controls are 44×44 CSS px or more.
for (const locale of locales) {
  for (const mode of settingModes) {
    test(`${locale}: at 320 CSS px the update pages have no horizontal scroll and 44 px controls (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await eachState(page, locale, async (state) => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth), state).toBeLessThanOrEqual(320);
        const controls = page.locator("main textarea, main input, main button, main .new-campaign-actions a");
        for (const box of await controls.evaluateAll((items) => items.map((item) => item.getBoundingClientRect()))) {
          expect(box.width, state).toBeGreaterThanOrEqual(44);
          expect(box.height, state).toBeGreaterThanOrEqual(44);
          expect(box.right, state).toBeLessThanOrEqual(320);
        }
      });
    });
  }
}
