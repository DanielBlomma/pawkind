import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors } from "./b12t";
import { at320 } from "./b12t-check";
import { fillSteps, saveDraft } from "./b12t-flow";
import { saveSettings, settingModes } from "./pages";

// B-12 K5 at 320 CSS px in each theme: the dashboard with a new Draft and the demo campaigns.
for (const locale of locales) {
  for (const [index, mode] of settingModes.entries()) {
    test(`${locale}: K5 dashboard: axe, reflow, visible content and 44×44 targets at 320 px (${mode.name})`, async ({ page }) => {
      const done = noConsoleErrors(page);
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await fillSteps(page, locale);
      await saveDraft(page, locale);
      await expect(page.getByRole("main").locator("li").first()).toContainText("Luna");
      await at320(page, `k5-${locale}-${index ? "all" : "std"}-dashboard`);
      done();
    });
  }
}
