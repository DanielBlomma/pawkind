import type { Page } from "@playwright/test";

const folder = new URL("../../../../.orkestern/bevis/", import.meta.url).pathname;

/** A full-page picture of the proof: .orkestern/bevis/{name}-{locale}-{width}.png (not in git). */
export async function shot(page: Page, name: string, locale: string) {
  const width = page.viewportSize()?.width;
  await page.screenshot({ path: `${folder}${name}-${locale}-${width}.png`, fullPage: true });
}

/** True when the page scrolls to the side. */
export const sideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
