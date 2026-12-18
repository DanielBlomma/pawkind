import { expect, test } from "@playwright/test";

import { card, locales, published } from "./b14";
import { saveSettings, settingModes } from "./pages";

// B-14: the donation tables work from 320 CSS px (#2125), also with all accessibility settings on.
for (const locale of locales) {
  for (const mode of settingModes) {
    test(`${locale}: at 320 CSS px each donation table fits in its card (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${locale}/shelters/demo`);
      await expect(page.getByRole("table").first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      for (const campaign of published) {
        const cardBox = (await card(page, campaign.name[locale]).boundingBox())!;
        const tableBox = (await card(page, campaign.name[locale]).getByRole("table").boundingBox())!;
        expect(tableBox.x).toBeGreaterThanOrEqual(cardBox.x);
        expect(tableBox.x + tableBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
      }
    });
  }
}
