import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { expectReflow, viewports } from "./reflow";
import { locales } from "./steps";

test.use({ document404: true });

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const mode of settingModes) {
      for (const locale of locales) {
        test(`K5 /${locale} the not-found page has its text and link without horizontal scroll (${mode.name})`, async ({ page }) => {
          const t = messages(locale).Campaign;
          await saveSettings(page, mode.storage);
          await page.goto(`/${locale}/campaigns/xyz`);
          await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.notFoundTitle);
          await expect(page.getByText(t.notFoundText, { exact: true })).toBeVisible();
          await expect(page.getByRole("link", { name: t.notFoundLink })).toBeVisible();
          await expectReflow(page);
        });
      }
    }
  });
}
