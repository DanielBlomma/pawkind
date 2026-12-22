import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

// B-96 criteria 2 and 4: before the page scripts run, the chips and "See all" are disabled (#2413), so an early push
// does nothing wrong.
test.use({ javaScriptEnabled: false });

for (const locale of ["en", "ms"]) {
  test(`/${locale}: the chips and See all are disabled until hydration`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const chips = page.locator(".browse-chips button");
    await expect(chips).toHaveCount(5);
    for (const chip of await chips.all()) await expect(chip).toBeDisabled();
    await expect(page.locator(".list-see-all")).toBeDisabled();
  });
}
