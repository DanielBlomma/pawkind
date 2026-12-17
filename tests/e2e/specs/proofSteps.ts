import path from "node:path";

import { expect, type Locator, type Page } from "@playwright/test";

/** The pictures of the proof go to BEVIS_DIR at 1280 and 390 CSS px, only when it is set. */
export async function takePictures(page: Page, name: string, fullPage = true) {
  if (!process.env.BEVIS_DIR) return;
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png`, fullPage });
  }
}

/** One picture of the viewport at the element goes to BEVIS_DIR, only when it is set. */
export async function proof(page: Page, name: string, at: Locator) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await at.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}
