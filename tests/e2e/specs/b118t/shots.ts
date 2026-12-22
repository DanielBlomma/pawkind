import type { Page } from "@playwright/test";

const folder = new URL("../../../../.orkestern/bevis/", import.meta.url).pathname;

/** A picture of the proof (not in git): en is {name}-{width}.png, ms is {name}-ms-{width}.png. */
export async function shot(page: Page, name: string, locale: string, fullPage = true) {
  const width = page.viewportSize()?.width;
  const lang = locale === "en" ? "" : `-${locale}`;
  await page.screenshot({ path: `${folder}${name}${lang}-${width}.png`, fullPage });
}

/** True when the page scrolls to the side. */
export const sideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
