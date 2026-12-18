import { expect } from "@playwright/test";

import { check320, fillFacts } from "./b12-new-320-check";
import { expectLoaded, pngPhoto } from "./b12-new-helpers";
import { locales, newCampaign } from "./b12-new-page";
import { test } from "./consoleErrors";
import { saveSettings, settingModes } from "./pages";

for (const locale of locales) {
  for (const mode of settingModes) {
    test(`${locale}: at 320 CSS px each step has no horizontal scroll, targets are 44×44 or more, and axe finds no serious issue (${mode.name})`, async ({ page }) => {
      const form = newCampaign(page, locale);
      const { t, main, heading, step } = form;
      const photo = await pngPhoto(page);
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${locale}/shelters/new`);
      const next = main.getByRole("button", { name: t.continue });

      // Step 1, with the errors and with the preview.
      await next.click();
      await expect(main.getByRole("alert")).toBeVisible();
      await check320(page, main);
      await main.getByLabel(t.photoLabel).setInputFiles(photo);
      const image = main.getByRole("img", { name: t.photoPreview });
      await expectLoaded(image);
      await check320(page, main);
      const preview = (await image.boundingBox())!;
      expect(preview.x + preview.width).toBeLessThanOrEqual(320);

      // Step 2, with all errors.
      await next.click();
      await next.click();
      await expect(main.getByRole("alert").getByRole("link")).toHaveCount(5);
      await check320(page, main);

      // Step 3.
      await fillFacts(form);
      await next.click();
      await expect(heading).toContainText(step(3));
      await check320(page, main);
    });
  }
}
