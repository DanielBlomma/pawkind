import type { Locator, Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";

/** The member sees the element at the two widths. The pictures go to BEVIS_DIR, only when it is set. */
export async function shoot(page: Page, name: string, at: Locator) {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await at.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await expectSeen(at);
    const dir = process.env.BEVIS_DIR;
    if (dir) await page.screenshot({ path: `${dir}/${name}-${width}.png` });
  }
}
