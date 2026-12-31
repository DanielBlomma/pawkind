import type { Page } from "@playwright/test";

/** Each language at each width of the proof pictures. */
export const views = (["en", "ms"] as const).flatMap((locale) => [
  { locale, viewport: { width: 1280, height: 800 } },
  { locale, viewport: { width: 390, height: 844 } },
]);

/** The time in ms from the navigation until the user sees all that check examines, also before the end of the load. */
export async function timedVisit(page: Page, path: string, check: () => Promise<void>) {
  const begin = Date.now();
  await page.goto(path, { waitUntil: "commit" });
  await check();
  return Date.now() - begin;
}

/** The two reads of Discover in the log. The browser also loads the campaign and shelter pages of the links in advance. */
export const discoverReads = (log: string[]) => log.filter((read) => !/(campaigns|shelter-pages)\//.test(read)).sort();

/** Waits for the load. Then a full-page picture goes to BEVIS_DIR, only when it is set. */
export async function picture(page: Page, name: string) {
  const dir = process.env.BEVIS_DIR;
  await page.waitForLoadState();
  if (!dir) return;
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${dir}/${name}-${page.viewportSize()?.width}.png`, fullPage: true });
}
