import type { Locator, Page } from "@playwright/test";

/** Saves a picture in BEVIS_DIR, only when it is set. */
export async function picture(page: Page, name: string, fullPage = false) {
  const dir = process.env.BEVIS_DIR;
  if (dir) await page.screenshot({ path: `${dir}/${name}-${page.viewportSize()?.width}.png`, fullPage });
}

/** A picture of the screen with this element in the middle. */
export async function pictureOf(page: Page, element: Locator, name: string) {
  await element.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await picture(page, name);
}

export const mapPicture = (page: Page, name: string) => pictureOf(page, page.locator("#map .map-card"), name);
