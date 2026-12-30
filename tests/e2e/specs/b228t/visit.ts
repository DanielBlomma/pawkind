import type { Page } from "@playwright/test";

/** Each test of a state runs in each language at each width of the proof pictures. */
export const views = (["en", "ms"] as const).flatMap((locale) => [
  { locale, viewport: { width: 1280, height: 800 } },
  { locale, viewport: { width: 390, height: 844 } },
]);

/** Opens the path, and gives the time in ms until the page is complete. */
export async function timedVisit(page: Page, path: string) {
  const begin = Date.now();
  await page.goto(path);
  return Date.now() - begin;
}

/** The two reads of Discover in the log. The browser also loads the campaign and shelter pages of the links in advance. */
export const discoverReads = (log: string[]) => log.filter((read) => !/(campaigns|shelter-pages)\//.test(read)).sort();

/** A full-page picture at the width of the page goes to BEVIS_DIR, only when it is set. */
export async function picture(page: Page, name: string) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${dir}/${name}-${page.viewportSize()?.width}.png`, fullPage: true });
}
