import { expect, type Page } from "@playwright/test";

import { discoverReference } from "./reference";

/** The look of the campaign list of Discover in this locale, after its fonts are loaded. */
export async function reference(page: Page, locale: string) {
  await page.goto(`/${locale}`);
  await expect(page.locator(".discover-list .campaign-label").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(discoverReference);
}
