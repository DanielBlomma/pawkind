import { expect } from "@playwright/test";

import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { lookFaults } from "./look";

// The not-found campaign page is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

for (const locale of locales) {
  for (const path of prototypePages) {
    test(`/${locale}${path} uses the fonts and the greens of Discover`, async ({ page }) => {
      await prepare(page);
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("main h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(lookFaults)).toEqual([]);
    });
  }
}
