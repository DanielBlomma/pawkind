import { expect } from "@playwright/test";

import { prepare, prototypePages } from "../b16/prototypePages";
import { scrollThrough, watchRequests } from "../b51/requests";
import { test } from "../consoleErrors";
import { locales, saveSettings, settingModes } from "../pages";
import { checkEachTheme } from "./checks";

/**
 * B-51 criterion 4: no horizontal scroll, no cut text, no overlap, full drawings and 44x44 primary targets.
 * 479 and 767 CSS px are just below the 30rem and 48rem breakpoints, where Larger text has the most risk (#2248).
 */
const widths = [320, 390, 479, 767, 1280];
test.use({ document404: true });

for (const width of widths) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const mode of settingModes) {
      for (const locale of locales) {
        for (const path of prototypePages) {
          test(`/${locale}${path} has a full layout (${mode.name})`, async ({ page, baseURL }) => {
            const { pending } = watchRequests(page, new URL(baseURL ?? "").origin);
            await saveSettings(page, mode.storage);
            await prepare(page);
            await page.goto(`/${locale}${path}`);
            await expect(page.locator("main h1")).toBeVisible();
            // Each lazy image loads, then the fonts and the images are ready.
            await scrollThrough(page, pending);
            await page.evaluate(() => document.fonts.ready);
            await checkEachTheme(page);
          });
        }
      }
    }
  });
}
