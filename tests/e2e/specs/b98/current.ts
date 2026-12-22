import type { Page } from "@playwright/test";

/** The sorted names of the header and footer links with aria-current="page". */
export const current = async (page: Page) =>
  (await page.locator('header a[aria-current="page"], footer a[aria-current="page"]').allTextContents()).sort();
