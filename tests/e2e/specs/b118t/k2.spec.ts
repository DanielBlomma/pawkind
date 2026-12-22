import { expect } from "@playwright/test";

import { locales } from "../b19/login";
import { test } from "../consoleErrors";
import { expectDemo, widths } from "./demo";
import { shot } from "./shots";

/** B-118 criterion 2: the Demo label, the four demo items and the reason of the flagged session, in en and ms. */
for (const locale of locales) {
  for (const width of widths) {
    test(`k2 ${locale} ${width}: the Demo label and the four demo items`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/moderation/demo`);
      await expectDemo(page, locale);
      const flagged = page.locator("main li.moderation-flagged");
      await flagged.scrollIntoViewIfNeeded();
      await expect(flagged).toBeInViewport();
      await shot(page, "k2", locale);
    });
  }
}
