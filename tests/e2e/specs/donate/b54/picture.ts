import type { Page } from "@playwright/test";

/** Saves a full-page picture when BEVIS_DIR is set. */
export async function picture(page: Page, name: string) {
  if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png`, fullPage: true });
}
