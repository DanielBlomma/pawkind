import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { seeAllCards } from "../../seeAll";
import { test } from "../../consoleErrors";
import { allRecords } from "../b21t/count";
import { locales, texts } from "./texts";

// Criterion 3: no button on Discover gives a simulated donation that the API does not record.
for (const locale of locales) {
  test(`B-54 k3 /${locale}: a push on each button of Discover gives no unrecorded donation`, async ({ page }) => {
    const t = texts[locale];
    const records = allRecords();
    await page.goto(`/${locale}`);
    const main = page.getByRole("main");
    await expect(page.locator(".browse-list > li").first()).toBeVisible();
    // B-96: See all goes away after its push, so the test pushes it first. A chip can remove a later button.
    await seeAllCards(page);
    for (const button of await page.getByRole("button").all()) {
      if ((await button.isVisible()) && (await button.isEnabled())) await button.click();
    }
    // The old Demo box showed this result after its button, and the API had no new record.
    await expect(main).not.toContainText(t.oldResult);
    expect(allRecords()).toBe(records);
    await proof(page, locale === "en" ? "k3" : "k3-ms");
  });
}
