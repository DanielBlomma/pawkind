import { expect, type Page } from "@playwright/test";

import { setWidth, widths } from "../axeStates/scan";

/** Does the check at each width. The page must not scroll to the side. */
export async function atEachWidth(page: Page, check: () => Promise<void>) {
  for (const width of widths) {
    await setWidth(page, width);
    await check();
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(scroll, `scroll to the side at ${width} px`).toBeLessThanOrEqual(0);
  }
}
