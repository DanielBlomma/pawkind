import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, shot, size } from "./title";

// K2 (B-130): without Larger text, the Discover list title has the same size as on main before T1 (e353685).
// The values below were measured on e353685 in Chromium: the font size, and the rendered height in en and ms.
const cases = [
  [320, "36px", { en: 73.4375, ms: 73.4375 }],
  [390, "36px", { en: 36.71875, ms: 73.4375 }],
  [768, "36px", { en: 36.71875, ms: 36.71875 }],
  [1024, "45.056px", { en: 45.953125, ms: 45.953125 }],
  [1280, "56.32px", { en: 57.4375, ms: 57.4375 }],
  [1440, "63.36px", { en: 64.625, ms: 64.625 }],
  [1920, "64px", { en: 65.265625, ms: 65.265625 }],
] as const;

for (const [width, font, heights] of cases) {
  test.describe(`at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 800 } });
    for (const locale of locales) {
      test(`K2 /${locale} at ${width} CSS px: the standard title is ${font}, as before T1`, async ({ page }) => {
        await page.goto(`/${locale}`);
        const standard = await size(page, locale);
        expect(standard).toMatchObject({ root: "16px", font });
        expect(standard.height).toBeCloseTo(heights[locale], 2);
        if (locale === "en" && (width === 1280 || width === 390)) await shot(page, locale, `k2-${width}`);
      });
    }
  });
}
