import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales } from "../pages";
import { openDonateForm } from "./donateForm";
import { showSpecimens } from "./specimens";
import { selectTheme, themeNames } from "./themeSteps";

for (const theme of themeNames) {
  for (const locale of locales) {
    test(`K6: /${locale} in theme ${theme}: each status shows an icon and a text, not only a colour`, async ({ page }) => {
      await openDonateForm(page, locale);
      await selectTheme(page, theme);
      await showSpecimens(page);
      // Continue without an amount shows the error of the page.
      await page.locator("main form button[type=submit]").click();

      // The notice and the error of the page, the four tones and the field errors.
      const statuses = page.locator("main .pk-status, main .pk-error");
      await expect(statuses).toHaveCount(8);
      for (const status of await statuses.all()) {
        const icon = status.locator("svg[data-icon]").first();
        await expect(icon).toBeVisible();
        const box = (await icon.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(16);
        expect(box.height).toBeGreaterThanOrEqual(16);
        const text = status.locator(".pk-status__title, span:not(:has(svg))").first();
        await expect(text).toBeVisible();
        await expect(text).not.toHaveText(/^\s*$/);
      }
      // Each tone has its own icon shape, so the tones differ also without colour.
      const shapes = await page
        .locator("main .pk-status > svg")
        .evaluateAll((icons) => icons.map((icon) => `${icon.getAttribute("data-icon")}:${icon.innerHTML}`));
      expect(new Set(shapes.map((shape) => shape.split(":")[0])).size).toBe(4);
      expect(new Set(shapes).size).toBe(4);
    });
  }
}
