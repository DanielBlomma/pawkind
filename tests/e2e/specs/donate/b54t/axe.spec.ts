import { expect } from "@playwright/test";

import { expectNoAxeIssueInEachTheme as axe } from "../../b8/axeInEachTheme";
import { test } from "../../consoleErrors";
import { settingModes } from "../../pages";
import { storeSponsorship } from "./stored";
import { locales } from "./texts";

// Criteria 1 and 2 (#2126): the sponsor pages with the API list, and Discover, have no serious axe issue.
for (const locale of locales) {
  test(`B-54 /${locale}: the sponsor pages and Discover have no serious axe issue in each theme and setting`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await storeSponsorship(page);
    for (const { storage } of settingModes) {
      for (const path of ["", "/sponsors", "/sponsors/dashboard"]) {
        await axe(page, `/${locale}${path}`, storage);
        await expect(page.getByRole("main").locator(".campaign-progress-text, .card-amount").first()).toBeVisible();
      }
    }
  });
}
