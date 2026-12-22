import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { sql } from "../../b31t/db/sql";
import { runStep } from "../../b61t/db/step";

// B-113 K3: after two guide resets, the seed campaigns keep the B-73 published times. The campaign page shows
// New only for the seed campaigns of 1 and 2 days, not for those of 14 days. The test first makes all seed times
// 30 days old, because the seed at the start of the API also writes them.
const cases = [
  ["rimau-eye-treatment", 1],
  ["max-sterilisation", 1],
  ["milo-vaccines", 0],
  ["bella-leg-surgery", 0],
] as const;

test("B-113 K3: the label New after two demo resets", async ({ page }) => {
  sql("UPDATE campaigns SET published_at = published_at - interval '30 days' WHERE is_demo AND published_at IS NOT NULL");
  runStep();
  runStep();
  for (const [slug, count] of cases) {
    await page.goto(`/en/campaigns/${slug}`);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("h1 + .campaign-labels > li").filter({ hasText: /^New$/ })).toHaveCount(count);
  }
});
