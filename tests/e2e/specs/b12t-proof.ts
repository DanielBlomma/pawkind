import path from "node:path";

import type { Page } from "@playwright/test";

/** Screenshots at 1280 and 390 CSS px into BEVIS_DIR, only when it is set. */
export async function proof(page: Page, name: string) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  const size = page.viewportSize();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: path.join(dir, `${name}-${width}.png`), fullPage: true });
  }
  if (size) await page.setViewportSize(size);
}
