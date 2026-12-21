import { expect } from "@playwright/test";

import { checkEachTheme } from "../b51t/checks";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { seeAllCards } from "../seeAll";

// B-96 criterion 4: Discover with all cards, in ms and en at 390 and 320, with no saved setting and with all settings
// on: no horizontal scroll, no cut text, no overlap, full images and 44x44 targets (the B-51 checks), in each theme.
for (const width of [390, 320]) {
  for (const locale of ["ms", "en"]) {
    for (const mode of settingModes) {
      test(`/${locale} at ${width} (${mode.name}): Discover has a full layout`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await saveSettings(page, mode.storage);
        await page.goto(`/${locale}`);
        await seeAllCards(page);
        await expect(page.locator(".browse-list > li")).toHaveCount(8);
        // Each lazy image loads before the checks.
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => window.scrollTo(0, 0));
        await checkEachTheme(page);
      });
    }
  }
}
