import { expect, type Page } from "@playwright/test";

import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "../axeStates/scan";
import { settingModes } from "../pages";

/** Opens the page again with only these saved settings. */
async function reopen(page: Page, storage: Record<string, string>) {
  await page.evaluate((values) => {
    for (const key of Object.keys(localStorage).filter((name) => name.startsWith("pawkind-"))) localStorage.removeItem(key);
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
  }, storage);
  await page.reload();
  const large = page.locator("html[data-text-size=large][data-view=simple]");
  await expect(large).toHaveCount(Object.keys(storage).length ? 1 : 0);
}

/**
 * No critical or serious axe issue and no scroll to the side: with the standard settings and with each setting on, at
 * 1280 and 390 CSS px, in each theme. ready proves that the page shows its state before each scan.
 */
export async function expectNoAxeIssue(page: Page, ready: () => Promise<void>) {
  for (const { storage } of settingModes) {
    for (const width of widths) {
      await setWidth(page, width);
      await reopen(page, storage);
      await ready();
      await expectNoSeriousIssueInEachTheme(page);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(scroll, `scroll to the side at ${width} px`).toBeLessThanOrEqual(0);
    }
  }
  await reopen(page, {});
}
