import { expect } from "@playwright/test";

import { expectNoAxeIssueInEachTheme } from "../b8/axeInEachTheme";
import { proof } from "../b12t-proof";
import { locales, messages } from "../b44-tester/steps";
import { test } from "../consoleErrors";
import { settingModes } from "../pages";
import { downPort } from "./down";

// The API does not answer: API_URL of the web app is the closed port B20_API_DOWN_PORT (down.config.ts).
test.skip(!downPort, "Only for the down run.");

for (const locale of locales) {
  test(`/${locale}: the browse page and the campaign page show a clear error`, async ({ page }) => {
    const t = messages[locale];
    await page.goto(`/${locale}`);
    await expect(page.locator(".browse-count")).toHaveText(t.Browse.loadError);
    await expect(page.locator(".browse-list > li")).toHaveCount(0);
    const box = await page.locator("#campaigns").getByRole("button", { name: t.Browse.tryAgain }).boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await proof(page, `down-browse-${locale}`);

    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Campaign.loadErrorTitle);
    await expect(page).toHaveTitle(`${t.Campaign.loadErrorTitle} – ${t.Metadata.title}`);
    await expect(page.getByText(t.Campaign.loadErrorText)).toBeVisible();
    await proof(page, `down-campaign-${locale}`);
  });

  test(`/${locale}: the error pages have no serious axe issue in each theme and setting`, async ({ page }) => {
    const t = messages[locale];
    for (const { storage } of settingModes) {
      await expectNoAxeIssueInEachTheme(page, `/${locale}`, storage);
      await expect(page.locator(".browse-count")).toHaveText(t.Browse.loadError);
      await expectNoAxeIssueInEachTheme(page, `/${locale}/campaigns/milo-vaccines`, storage);
      await expect(page.locator("h1")).toHaveText(t.Campaign.loadErrorTitle);
    }
  });
}
