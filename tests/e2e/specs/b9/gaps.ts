import { expect, type Page } from "@playwright/test";

/** B-154 T2: adds one element at the end of main, after the page shows its h1. */
export async function add(page: Page, html: string) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("main").evaluate((main, element) => main.insertAdjacentHTML("beforeend", element), html);
}
