import { expect, type Page } from "@playwright/test";

import { checkEachTheme } from "../b51t/checks";
import { openDecoded } from "../b51t/labelPage";
import { test } from "../consoleErrors";
import { locales } from "../pages";

const label = "main h1 ~ .demo-label";
const photo = "main .campaign-image";
const photoUnderLabel = "main h1 ~ .demo-label + .pk-card .campaign-image";

/** Opens the campaign page at the width and expects the visible Demo label directly above the card of the photo. */
async function openCampaign(page: Page, locale: string, width: number) {
  await page.setViewportSize({ width, height: 800 });
  await openDecoded(page, `/${locale}/campaigns/milo-vaccines`, photo);
  await expect(page.locator(label)).toBeVisible();
  await expect(page.locator(label)).toHaveText("Demo");
  await expect(page.locator(photoUnderLabel)).toBeVisible();
}

// B-131 K1: the B-51 layout checks pass on the campaign page with the visible Demo label above the photo.
for (const locale of locales) {
  for (const width of [320, 390]) {
    test(`/${locale} campaign page passes the B-51 layout checks at ${width} CSS px`, async ({ page }) => {
      await openCampaign(page, locale, width);
      await page.evaluate(() => document.fonts.ready);
      await checkEachTheme(page);
    });
  }
}

for (const width of [1280, 390]) {
  test(`the campaign photo and its Demo label at ${width} CSS px (proof picture)`, async ({ page }, testInfo) => {
    await openCampaign(page, "en", width);
    await page.locator("main h1").scrollIntoViewIfNeeded();
    // The picture stays in the output of the test; copy it to the proof folder only for the handoff of B-131.
    await page.screenshot({ path: testInfo.outputPath(`k1-${width}.png`) });
  });
}
