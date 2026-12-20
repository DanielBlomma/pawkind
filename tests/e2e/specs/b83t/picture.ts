import type { Locator, Page } from "@playwright/test";

/** Pictures of the item at 1280 and 390 CSS px in BEVIS_DIR, only when it is set. */
export async function pictures(page: Page, item: Locator, name: string) {
  const dir = process.env.BEVIS_DIR;
  for (const width of dir ? [1280, 390] : []) {
    await page.setViewportSize({ width, height: 1000 });
    await item.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await page.screenshot({ path: `${dir}/${name}-${width}.png` });
  }
}
