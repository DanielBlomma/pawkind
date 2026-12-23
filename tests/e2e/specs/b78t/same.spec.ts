import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { differences } from "./compare";
import { reference } from "./discover";
import { looks } from "./looks";
import { oldFontUses } from "./oldFont";

// The not-found campaign page is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

/** B-78 criteria 1 and 2: each page outside Discover has the look of the same element type on Discover. */
for (const locale of locales) {
  for (const path of prototypePages.filter((path) => path !== "")) {
    test(`/${locale}${path} has the fonts and the greens of Discover`, async ({ page }) => {
      const ref = await reference(page, locale);
      await prepare(page);
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("main h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(differences(await page.evaluate(looks, "main"), ref)).toEqual([]);
      expect(await page.evaluate(oldFontUses)).toEqual([]);
      if (path === "/campaigns/milo-vaccines") await proof(page, locale === "en" ? "k2" : "k2-ms");
      if (path === "/help") await proof(page, locale === "en" ? "k1" : "k1-ms");
    });
  }
}
