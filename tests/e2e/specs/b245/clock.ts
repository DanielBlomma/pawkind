import type { Page } from "@playwright/test";

/**
 * Stops the timers of the page, so that no suggestion appears before the first measurement, also on a slow computer. Call
 * page.clock.install() before the page opens. Gives the function that starts the timers again, in real time.
 */
export async function stopClock(page: Page) {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 5000);
  return () => page.clock.resume();
}
