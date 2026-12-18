import type { Page } from "@playwright/test";

import { uuid } from "../steps";

/** Pushes Confirm with click() and gives the idempotency key that the server action request sends to the app. */
export async function sentKey(page: Page, click: () => Promise<void>) {
  const request = page.waitForRequest((r) => r.method() === "POST" && r.url().includes("/donate/review"));
  await click();
  return (await request).postData()?.match(new RegExp(uuid))?.[0] ?? "";
}
