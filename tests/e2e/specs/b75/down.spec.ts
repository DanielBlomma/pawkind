import { expect } from "@playwright/test";

import { expectNoAxeIssueInEachTheme } from "../b8/axeInEachTheme";
import { downPort } from "../b20t/down";
import { test } from "../consoleErrors";
import { settingModes } from "../pages";
import { locales, texts } from "./shelter";

// The API does not answer: API_URL of the web app is the closed port B20_API_DOWN_PORT. Use --workers=1.
test.skip(!downPort, "Only for the API down run.");

for (const locale of locales) {
  test(`/${locale}: the shelter page shows the error state of Discover, with no serious axe issue`, async ({ page }) => {
    const t = texts[locale];
    await page.goto(`/${locale}/shelter/paws-haven-kl`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.ShelterPage.loadErrorTitle);
    await expect(page.getByRole("status")).toHaveText(t.Browse.loadError);
    const box = await page.getByRole("button", { name: t.Browse.tryAgain }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    for (const { storage } of settingModes) {
      await expectNoAxeIssueInEachTheme(page, `/${locale}/shelter/paws-haven-kl`, storage);
    }
  });
}
