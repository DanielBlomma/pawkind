import { expect, type Page } from "@playwright/test";

import { locales, type Loc } from "../b12t";
import { panelOf, stories } from "../b180/suggestions";
import { openDemo } from "../b180t/draft";
import { words } from "../b180t/words";
import { test } from "../consoleErrors";
import { stopClock } from "./clock";
import { sizes, topOf } from "./place";
import { typesOn } from "./typesOn";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

async function open(page: Page, locale: Loc, size: (typeof sizes)[number]) {
  await page.setViewportSize(size);
  await page.clock.install();
  return openDemo(page, locale);
}

for (const size of sizes) {
  for (const locale of locales) {
    // At 1280 px, this is also the end of the page: the preview is longer than the form, so the page does not grow.
    test(`${locale} ${size.width}: K1 the field stays after a scroll, with the panel above the window`, async ({ page }) => {
      const { field } = await open(page, locale, size);
      const { panel } = panelOf(page, locale);
      await typesOn(page, locale, async () => {
        await page.evaluate((top) => window.scrollBy(0, top - 20), await topOf(field("need")));
        await expect(panel).not.toBeInViewport();
      });
    });

    test(`${locale} ${size.width}: K1 the page does not move when the shelter scrolled away from the field`, async ({ page }) => {
      const { field } = await open(page, locale, size);
      const { texts } = panelOf(page, locale);
      const go = await stopClock(page);
      await field("story").fill(words[locale].story);
      await field("need").click();
      await page.evaluate(() => window.scrollTo(0, 100));
      await expect(field("need")).not.toBeInViewport();
      await expect(texts).toHaveCount(1);
      await go();
      await expect(texts).toHaveText(stories(locale), { timeout: 5000 });
      expect(await scrollY(page)).toBe(100);
      await expect(field("need")).toBeFocused();
    });
  }
}
