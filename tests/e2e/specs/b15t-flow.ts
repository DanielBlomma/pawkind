import { expect, type Page } from "@playwright/test";

/** Confirms a sponsorship with a choice in the URL of the discovery page. */
export async function sponsor(page: Page, locale: string, ids: string, amount: string) {
  await page.goto(`/${locale}/sponsors?campaigns=${ids}&amount=${amount}`);
  // The field gets the amount of the URL only after hydration. A click before it sends the native form.
  await expect(page.getByRole("main").getByRole("textbox")).toHaveValue(amount);
  await page.getByRole("main").getByRole("button").last().click();
  await expect(page).toHaveURL(/\/sponsors\/review\?/);
  await page.getByRole("main").getByRole("button").last().click();
  await expect(page).toHaveURL(/\/sponsors\/confirmation\?ref=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
}

/** The proof pictures at 1280 and 390 CSS px, only when BEVIS_DIR is set. */
export async function pictures(page: Page, name: string) {
  if (!process.env.BEVIS_DIR) return;
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png`, fullPage: true });
  }
}
