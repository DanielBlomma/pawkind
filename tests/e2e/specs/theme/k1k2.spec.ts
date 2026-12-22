import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, pages, saveReceipt } from "../pages";
import { expectListedContrast } from "./contrast";
import { themeNames } from "./themeSteps";

const notFound = "/campaigns/no-such-campaign";
// renderedPairs takes pictures of each svg paint; an animation must not move a shape between them (B-79).
test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const theme of themeNames) {
  for (const locale of locales) {
    for (const path of pages.filter((path) => path !== notFound)) {
      test(`K1 K2: /${locale}${path} in theme ${theme}: each rendered colour pair is in the contrast list and has the contrast of its use`, async ({ page }) => {
        await saveReceipt(page); // The receipt and the confirmation pages show a successful result.
        await page.goto(`/${locale}${path}`);
        await expectListedContrast(page, theme);
        if (path.includes("/review")) await expect(page).toHaveURL(new RegExp(`/${locale}${path.split("?")[0]}`));
      });
    }
  }
}
