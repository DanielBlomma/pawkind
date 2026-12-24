import { expect, type Page } from "@playwright/test";

/** B-154 T2: adds one element at the end of main, after the page shows its h1. */
export async function add(page: Page, html: string) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("main").evaluate((main, element) => main.insertAdjacentHTML("beforeend", element), html);
}

/**
 * The check passes on the clean page (the baseline). Then one added element makes it fail with the error of the
 * expected check, so a fault of a different check cannot make the test pass.
 */
export async function expectGap(page: Page, check: (page: Page) => Promise<void>, html: string, error: RegExp) {
  await check(page);
  await add(page, html);
  await expect(check(page)).rejects.toThrow(error);
}
