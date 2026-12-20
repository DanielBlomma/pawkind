import { expect, type Locator, type Page } from "@playwright/test";

/** The links of each navigation of the page. */
export const nav = (page: Page) => page.getByRole("navigation").getByRole("link").all();

/** Each element is visible, is in the width of the viewport, and the page has no horizontal scroll. */
export async function expectInView(page: Page, locators: Locator[]) {
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  for (const locator of locators) {
    await expect(locator).toBeVisible();
    const box = (await locator.boundingBox())!;
    expect(box.x, String(locator)).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, String(locator)).toBeLessThanOrEqual(width + 0.5);
  }
}

/** A primary touch target is 44×44 CSS px or more (memory #2125). */
export async function expectTarget(locator: Locator) {
  const box = (await locator.boundingBox())!;
  expect(box.width, String(locator)).toBeGreaterThanOrEqual(44);
  expect(box.height, String(locator)).toBeGreaterThanOrEqual(44);
}
