import { expect, type Page } from "@playwright/test";

import { setTheme, themes } from "../themes";

/**
 * Watches the requests of the page. external gets each URL with another origin than the app.
 * data: and blob: URLs stay in the page, so they are not external.
 */
export function watchRequests(page: Page, appOrigin: string) {
  const external: string[] = [];
  const pending = new Set<object>();
  page.on("request", (request) => {
    pending.add(request);
    const url = request.url();
    if (url.startsWith("data:") || url.startsWith("blob:")) return;
    if (new URL(url).origin !== appOrigin) external.push(url);
  });
  page.on("requestfinished", (request) => pending.delete(request));
  page.on("requestfailed", (request) => pending.delete(request));
  return { external, pending };
}

/** Scrolls the page to the end in steps, so that each lazy image starts to load. Then waits for each request. */
export async function scrollThrough(page: Page, pending: Set<object>) {
  await page.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += innerHeight / 2) {
      scrollTo(0, y);
      // Two frames, so the browser can see the images that come into view.
      await new Promise((done) => requestAnimationFrame(done));
      await new Promise((done) => requestAnimationFrame(done));
    }
    scrollTo(0, 0);
  });
  await expect.poll(() => pending.size).toBe(0);
}

/** Sets each theme, as the Theme select of the Settings page does, and scrolls through the page in each theme. */
export async function eachTheme(page: Page, pending: Set<object>) {
  for (const theme of themes) {
    await setTheme(page, theme);
    await scrollThrough(page, pending);
  }
}
