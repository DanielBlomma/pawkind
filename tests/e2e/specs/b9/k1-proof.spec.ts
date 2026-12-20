import { expect } from "@playwright/test";

import { amountStep, text, widths } from "./data";
import { proofAtTitle, test } from "./fixture";
import { expectSummary, field, mainAlert, typeOther } from "./steps";

for (const width of widths) {
  test(`K1 comma proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("en"));
    await typeOther(page, "en", "25,50");
    await expect(mainAlert(page)).toHaveText(text.en.comma);
    await proofAtTitle(page, `k1-comma-error-${width}`);
    await field(page, "en").fill("1,000");
    await page.getByRole("button", { name: text.en.continue }).click();
    await expectSummary(page, "en", "1,000");
    await proofAtTitle(page, `k1-comma-review-${width}`);
  });
}

for (const width of widths) {
  test(`K1 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("en"));
    await typeOther(page, "en", "abc");
    await expect(mainAlert(page)).toHaveText(text.en.format);
    await proofAtTitle(page, `k1-${width}`);
  });
}
