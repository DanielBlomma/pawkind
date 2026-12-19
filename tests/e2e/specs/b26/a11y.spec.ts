import { expect, type Page } from "@playwright/test";

import { locales } from "../b19/login";
import { pageLayout } from "../b15t-k5-layout";
import { axeInEachTheme } from "../b62/axe";
import { test } from "../consoleErrors";
import { logInModerator } from "./moderator";

const controls = "button, textarea, .pk-button, .draft-link";

/** No side scroll, nothing outside the page, and each control 44x44 CSS px or more, at 320 CSS px. */
async function fitsAt320(page: Page) {
  await page.setViewportSize({ width: 320, height: 800 });
  const layout = await page.evaluate(pageLayout, controls);
  expect(layout).toEqual({ scroll: 0, outside: [], small: [], broken: [] });
  await page.setViewportSize({ width: 1280, height: 800 });
}

/** B-26: the queue, the audit history and the page without access pass axe in each theme, and work at 320 CSS px. */
for (const locale of locales) {
  test(`${locale}: the review queue and the audit history pass axe and fit 320 CSS px`, async ({ page }) => {
    await logInModerator(page, locale);
    await expect(page.locator("li.moderation-item button").first()).toBeEnabled();
    await axeInEachTheme(page);
    await fitsAt320(page);
    await page.goto(`/${locale}/moderation/shelters/paws-haven-kl`);
    await expect(page.locator("main h1")).toBeVisible();
    await axeInEachTheme(page);
    await fitsAt320(page);
  });

  test(`${locale}: the page for a visitor passes axe and fits 320 CSS px`, async ({ page }) => {
    await page.goto(`/${locale}/moderation`);
    await axeInEachTheme(page);
    await fitsAt320(page);
  });
}
