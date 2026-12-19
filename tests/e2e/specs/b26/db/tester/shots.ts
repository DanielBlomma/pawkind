import type { Page } from "@playwright/test";

import { picture } from "../../../donate/b21t/seen";

/** Two animation frames: the layout of the new width is done. */
const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

/** The proof pictures of the page at 1280 and 390 CSS px, full page, from the top. Then the width is 1280 again. */
export async function snap(page: Page, name: string) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(frames);
    await page.screenshot({ path: picture(`${name}-${width}`), fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 720 });
}
