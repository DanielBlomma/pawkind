import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { setLarger, shot, size } from "./title";

// K1 edge widths (B-130): Larger text makes the title larger at each width, up to the 4rem cap (80 px).
const cases = [
  [390, "36px", "45px"],
  [1024, "45.056px", "56.32px"],
  [1440, "63.36px", "79.2px"],
  [1920, "64px", "80px"],
] as const;

for (const [width, standard, large] of cases) {
  test.describe(`at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test(`K1 /en at ${width} CSS px: the title is ${standard}, and ${large} with Larger text`, async ({ page }) => {
      await page.goto("/en");
      const before = await size(page, "en");
      expect(before.font).toBe(standard);
      await setLarger(page, "en", true);
      const on = await size(page, "en");
      expect(on).toMatchObject({ root: "20px", font: large });
      expect(on.height).toBeGreaterThan(before.height);
      if (width === 390) await shot(page, "en", "k1-390");
    });
  });
}
