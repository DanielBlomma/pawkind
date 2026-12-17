import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { test } from "../consoleErrors";
import { settingModes } from "../pages";
import { expectNoAxeIssueInEachTheme } from "./axeInEachTheme";
import { locales } from "./steps";

// K5: axe-core on each campaign page.
for (const mode of settingModes) {
  for (const locale of locales) {
    for (const { campaign } of campaignViews) {
      const pagePath = `/campaigns/${campaign.id}`;
      test(`K5 /${locale}${pagePath} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await expectNoAxeIssueInEachTheme(page, `/${locale}${pagePath}`, mode.storage);
      });
    }
  }
}
