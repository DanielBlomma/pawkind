import type { Page } from "@playwright/test";

import { demoKey } from "../demoStore";

/** Runs in the page: takes the lock and never ends it. The result comes when this page has the lock. */
async function takeLock(key: string) {
  const never = new Promise(() => undefined);
  await new Promise<void>((done) => {
    const hold = () => (done(), never);
    void navigator.locks.request(key, hold);
  });
}

/**
 * Another tab of the browser holds the lock of the demo store, so no save of the demo can end. Gives the function that ends
 * the lock.
 */
export async function holdDemo(page: Page) {
  const other = await page.context().newPage();
  await other.goto("/en/settings");
  await other.evaluate(takeLock, demoKey);
  await page.bringToFront();
  return () => other.close();
}
