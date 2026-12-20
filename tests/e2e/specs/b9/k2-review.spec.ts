import { expect } from "@playwright/test";

import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { amountStep, locales, review, text, widths } from "./data";
import { proofAtTitle, test } from "./fixture";
import { expectSummary, typeOther } from "./steps";

// K2: the review page shows the amount, the campaign and the shelter.
test("K2 /en and /ms the review page of each campaign shows the amount, the campaign and the shelter", async ({ page }) => {
  for (const locale of locales) {
    for (const view of campaignViews) {
      await page.goto(review(locale, "?amount=20", view.campaign.id));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text[locale].reviewTitle);
      await expectSummary(page, locale, "20", view);
    }
  }
});

for (const query of ["", "?amount=", "?amount=abc", "?amount=0", "?amount=4.99", "?amount=10000.01", "?amount=-5", "?amount=20&amount=30"]) {
  test(`K2 the review page with no valid amount (${query || "no query"}) opens the amount step with no amount`, async ({ page }) => {
    await page.goto(review("en", query));
    await expect(page).toHaveURL(amountStep("en"));
    await expect(page.getByRole("group", { name: text.en.legend })).toBeVisible();
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  });
}

for (const width of widths) {
  test(`K2 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("en"));
    await typeOther(page, "en", "25.50");
    await expectSummary(page, "en", "25.50");
    await proofAtTitle(page, `k2-${width}`);
  });
}
