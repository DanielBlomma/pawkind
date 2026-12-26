import type { Page } from "@playwright/test";

import { locales, type Loc } from "../b19/login";

const sizes = [{ width: 1280, height: 900 }, { width: 390, height: 844 }];
/** Each width with each language. A test sets the width before its first page and keeps it. */
export const cases = sizes.flatMap((viewport) => locales.map((locale) => ({ viewport, locale })));

/** A full-page picture at the width of the test, in BEVIS_DIR, only when it is set: k1-390.png, or k1-ms-390.png. */
export async function picture(page: Page, name: string, locale: Loc) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await page.evaluate(() => window.scrollTo(0, 0));
  const file = [name, ...(locale === "ms" ? ["ms"] : []), page.viewportSize()?.width].join("-");
  await page.screenshot({ path: `${dir}/${file}.png`, fullPage: true });
}
