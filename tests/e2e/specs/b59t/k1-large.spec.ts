import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings } from "../pages";

// K1 edge case (B-59, #2248, #2249): Larger text and high contrast at 320 CSS px.
test.use({ viewport: { width: 320, height: 800 } });

for (const locale of ["en", "ms"] as const) {
  test(`K1 /${locale} with Larger text and high contrast at 320 px, each chip is 44x44 and fully visible`, async ({ page }) => {
    await saveSettings(page, { "pawkind-text-size": "large", "pawkind-theme": "high-contrast" });
    await page.goto(`/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "high-contrast");
    const chips = page.locator("main [role=group] button");
    await expect(chips).toHaveCount(5);
    for (const chip of await chips.all()) {
      await expect(chip).toBeEnabled();
      const box = (await chip.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      expect(await chip.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
