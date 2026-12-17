import { test } from "../consoleErrors";
import { settingModes } from "../pages";
import { expectNoAxeIssueInEachTheme } from "./axeInEachTheme";
import { locales } from "./steps";

test.use({ document404: true });

// K5: axe-core on the not-found page of an unknown campaign.
for (const mode of settingModes) {
  for (const locale of locales) {
    test(`K5 /${locale}/campaigns/xyz has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
      await expectNoAxeIssueInEachTheme(page, `/${locale}/campaigns/xyz`, mode.storage);
    });
  }
}
