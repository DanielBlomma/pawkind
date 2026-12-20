import { expect } from "@playwright/test";

import { amountStep, locales, review, rm, text, widths } from "./data";
import { proofAtTitle, test } from "./fixture";
import { expectNotice } from "./notice";
import { mainAlert } from "./steps";

// K3: the simulation notice on the amount step and the review page, in en and ms.
for (const locale of locales) {
  for (const width of widths) {
    test(`K3 /${locale} at ${width} CSS px the notice shows on the amount step, with an error, and on the review page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(amountStep(locale));
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expectNotice(page, locale);
      await page.getByRole("button", { name: text[locale].continue }).click();
      await expect(mainAlert(page)).toHaveText(text[locale].choose);
      await expectNotice(page, locale);
      await page.getByRole("radio", { name: rm("20") }).check();
      await page.getByRole("button", { name: text[locale].continue }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text[locale].reviewTitle);
      await expectNotice(page, locale);
      if (locale === "ms") {
        await page.goto(amountStep("ms"));
        await proofAtTitle(page, `k3-${width}`);
        await page.goto(review("ms", "?amount=20"));
        await proofAtTitle(page, `k3-review-${width}`);
      }
    });
  }
}
