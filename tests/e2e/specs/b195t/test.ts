import type { Page } from "@playwright/test";

import { test as base } from "../b194/member";
import { sql } from "../b28/db";

/** The idempotency keys that the app writes in the URL of the page when the sponsor confirms. */
function watchKeys(page: Page) {
  const keys = new Set<string>();
  page.on("framenavigated", (frame) => {
    const key = frame === page.mainFrame() && new URL(frame.url()).searchParams.get("key");
    if (key) keys.add(key);
  });
  return keys;
}

/** keys: the keys of the test. Their sponsorship records are deleted at the end, also after a failure. */
export const test = base.extend<{ keys: Set<string> }>({
  keys: [async ({ page }, use) => {
    const keys = watchKeys(page);
    try {
      await use(keys);
    } finally {
      for (const key of keys) sql("DELETE FROM sponsor_preferences WHERE CAST(idempotency_key AS text) = :key", { key });
    }
  }, { auto: true }],
});
