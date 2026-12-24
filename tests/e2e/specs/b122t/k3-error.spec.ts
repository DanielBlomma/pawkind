import { expect } from "@playwright/test";

import { locales, stepText, texts } from "../b12t";
import { test } from "../consoleErrors";
import { acceptPhoto, select } from "./flow";
import { expectSeen, tablePhoto } from "./see";

const broken = { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("This is not a photo.") };

// K3 error case: a file that is not a photo is a real error, not a tip. It stays on step 1. A photo then goes on.
for (const locale of locales) {
  test(`${locale}: K3 a broken photo file stops step 1 with an error, and a blurred photo then continues`, async ({ page }) => {
    const [t, main] = [texts[locale].NewCampaign, page.getByRole("main")];
    await page.goto(`/${locale}/shelters/new`);
    await select(page, locale, broken);
    await expectSeen(main.getByText(t.errors.photoType).first());
    await main.getByRole("button", { name: t.continue }).click();
    await expect(main.locator("h1")).toContainText(stepText(locale, 1));
    await expect(main.getByRole("img", { name: t.photoPreview })).toHaveCount(0);
    await select(page, locale, tablePhoto("p4-blur.jpg"));
    await acceptPhoto(page, locale);
  });
}
