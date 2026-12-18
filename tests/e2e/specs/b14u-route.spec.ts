import { expect, test } from "@playwright/test";

import { locales, texts } from "./b14u";

// B-14: only the published campaigns of the demo shelter get updates.
for (const locale of locales) {
  test(`${locale}: the update page of a campaign of another shelter goes back to the dashboard`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/coco-food/update`);
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts[locale].Shelter.title);
  });

  test(`${locale}: the update page of an unknown campaign is the 404 page`, async ({ page }) => {
    const response = await page.goto(`/${locale}/campaigns/no-such-campaign/update`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts[locale].Campaign.notFoundTitle);
  });
}
