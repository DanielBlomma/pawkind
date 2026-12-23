import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings } from "../pages";

// At 320 and 390 CSS px the Discover list title fits the page in en and ms, with and without Larger text.
for (const width of [320, 390]) {
  test.describe(`at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 800 } });
    for (const locale of ["en", "ms"] as const) {
      for (const [size, root] of [["standard", "16px"], ["large", "20px"]]) {
        test(`/${locale} with ${size} text, the title fits the page`, async ({ page }) => {
          await saveSettings(page, { "pawkind-text-size": size });
          await page.goto(`/${locale}`);
          await expect(page.locator("html")).toHaveCSS("font-size", root);
          const title = page.locator(".list-title");
          await expect(title).toBeVisible();
          const box = (await title.boundingBox())!;
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(width);
          expect(await title.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        });
      }
    }
  });
}
