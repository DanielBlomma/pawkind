import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, pages } from "../pages";
import { expectListedContrast } from "./contrast";
import { themeNames } from "./themeSteps";

// The page of an unknown campaign has the 404 status by design (B-44).
const path = "/campaigns/no-such-campaign";
// renderedPairs takes pictures of each svg paint; an animation must not move a shape between them (B-79).
test.use({ document404: true, contextOptions: { reducedMotion: "reduce" } });

for (const theme of themeNames) {
  for (const locale of locales) {
    test(`K1 K2: /${locale}${path} in theme ${theme}: each rendered colour pair is in the contrast list and has the contrast of its use`, async ({ page }) => {
      expect(pages).toContain(path);
      const response = await page.goto(`/${locale}${path}`);
      expect(response?.status()).toBe(404);
      await expectListedContrast(page, theme);
    });
  }
}
