import type { Page } from "@playwright/test";

/** Opens Settings after hydration. */
export async function settings(page: Page, locale: string) {
  await page.goto(`/${locale}/settings`);
  await page.waitForLoadState("networkidle");
}

/** One full-page picture goes to BEVIS_DIR, only when it is set. */
export async function picture(page: Page, name: string) {
  if (!process.env.BEVIS_DIR) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png`, fullPage: true });
}

/** The language and width of each proof picture. en at 1280 and ms at 390 get the short names (k1-1280, k1-390). */
export const combos = [
  ["en", 1280],
  ["ms", 390],
  ["ms", 1280],
  ["en", 390],
] as const;

export const nameOf = (criterion: number, locale: string, width: number) =>
  (locale === "en") === (width === 1280) ? `k${criterion}-${width}` : `k${criterion}-${locale}-${width}`;
