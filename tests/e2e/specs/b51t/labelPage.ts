import { expect, type Page } from "@playwright/test";

/** Opens the page, then shows the image of the selector and waits until it is decoded. */
export async function openDecoded(page: Page, path: string, selector: string) {
  await page.goto(path);
  const image = page.locator(selector);
  await image.scrollIntoViewIfNeeded();
  await expect(image).toBeVisible();
  await image.evaluate((element) => (element as HTMLImageElement).decode());
}

/** The fault of demoLabelFaults for the image with the src name. */
export const noLabel = (name: string | null) => [`${name ?? ""} has no visible Demo label`];
