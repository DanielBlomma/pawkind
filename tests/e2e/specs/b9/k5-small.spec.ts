import { saveSettings, settingModes } from "../pages";
import { locales } from "./data";
import { test } from "./fixture";
import { checkAmountStep } from "./small-amount";
import { checkReview } from "./small-review";

// K5 also: small screens and 200% zoom (640×360) keep the notice, the error, the controls and the summary visible.
for (const viewport of [{ width: 320, height: 640 }, { width: 640, height: 360 }]) {
  for (const mode of settingModes) {
    for (const locale of locales) {
      test(`K5 /${locale} at ${viewport.width}×${viewport.height} the flow keeps its content visible and its targets large (${mode.name})`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await saveSettings(page, mode.storage);
        await checkAmountStep(page, locale);
        await checkReview(page, locale);
      });
    }
  }
}
