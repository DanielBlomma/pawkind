import { expect } from "@playwright/test";

import { checkBrowse, expectDemoMark, proof } from "./b42/browse";
import { campaigns, locales, modes, widths } from "./b42/drawings";
import { expectFullDrawing } from "./b42/fullDrawing";
import { test } from "./consoleErrors";
import { saveSettings } from "./pages";

// K2: the browse cards and the campaign pages show the full drawing.
for (const width of widths) {
  for (const locale of locales) {
    for (const mode of modes) {
      const where = `${width} CSS px, ${locale}, ${mode.name}`;

      test(`K2: the browse cards and the campaign pages show the full drawing at ${where}`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}`);
        await checkBrowse(page, locale, where);
        const shot = mode.name === "standard" && locale === "en" ? `k2-${width}` : "";
        if (shot) await proof(page, shot, page.locator(".browse-list"));
        if (locale === "ms" && mode.name === "high contrast") await proof(page, `k2-ms-high-contrast-${width}`, page.locator(".browse-list"));
        if (locale === "en" && mode.name === "large text") await proof(page, `k2-large-text-${width}`, page.locator(".browse-list"));

        for (const [animal, id] of Object.entries(campaigns)) {
          await page.goto(`/${locale}/campaigns/${id}`);
          const image = page.locator("main img.campaign-image");
          await expect(image).toHaveCount(1);
          expect(await image.getAttribute("src")).toBe(`/demo/${animal}.svg`);
          await expectFullDrawing(image, `${where} /${locale}/campaigns/${id}`);
          await expectDemoMark(page.locator("main"));
          if (shot) await proof(page, `k2-campaign-${animal}-${width}`, page.locator("main h1"));
        }
      });
    }
  }
}
