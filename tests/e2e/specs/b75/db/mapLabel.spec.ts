import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { saveSettings } from "../../pages";
import { mapParts } from "../../b75map/map";
import { setPlace, shelterIn } from "./place";

// B-75 criterion 1: a long map label with more shelters than the seed. The test changes a place in the database, so
// it runs one at a time after the other tests, and it removes the place again.
// Larger text, then also High contrast (the init scripts add up), at 320 and just above the 360 px breakpoint.
const settings: Record<string, string>[] = [{ "pawkind-text-size": "large" }, { "pawkind-theme": "high-contrast" }];

for (const locale of ["en", "ms"]) {
  test(`/${locale} with Larger text: a Negeri Sembilan label gives no horizontal scroll`, async ({ page, request }) => {
    const added = await shelterIn(request, "negeri-sembilan");
    try {
      for (const setting of settings) {
        await saveSettings(page, setting);
        for (const width of [320, 353, 361]) {
          await page.setViewportSize({ width, height: 800 });
          await page.goto(`/${locale}`, { waitUntil: "networkidle" });
          await expect(mapParts(page).dots.filter({ hasText: "Negeri Sembilan" })).toHaveCount(1);
          expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} px`).toBe(width);
        }
      }
    } finally {
      setPlace(added.id, "");
    }
  });
}
