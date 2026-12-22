import type { Locator, Page } from "@playwright/test";

/**
 * True when the focus outline of the element shows on the screen: a picture of the element with its outline area
 * changes when only the outline colour becomes transparent. An outline in the colour of the background shows nothing.
 */
export async function outlineShows(page: Page, element: Locator) {
  const box = (await element.boundingBox())!;
  const clip = { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 };
  const withOutline = await page.screenshot({ clip });
  await element.evaluate((node) => node.style.setProperty("outline-color", "transparent", "important"));
  const without = await page.screenshot({ clip });
  await element.evaluate((node) => node.style.removeProperty("outline-color"));
  return !withOutline.equals(without);
}
