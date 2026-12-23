import type { Locator, Page } from "@playwright/test";

/** The pictures of a criterion at 1280 and 390 CSS px in BEVIS_DIR, only when it is set: the part or the full page. */
export async function pictures(page: Page, name: string, part?: Locator) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const path = `${dir}/${name}-${width}.png`;
    if (part) await part.screenshot({ path });
    else await page.screenshot({ path, fullPage: true });
  }
}
