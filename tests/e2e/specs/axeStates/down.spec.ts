import { expect } from "@playwright/test";

import { downPort } from "../b20t/down";
import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { locales, saveSettings, settingModes } from "../pages";
import { expectNoSeriousIssueInEachTheme } from "./scan";

// B-138: the error state of each page that reads the API, in the "API down" run (API_URL on B20_API_DOWN_PORT).
test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");
test.use({ document404: true });

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const path of prototypePages) {
      test(`/${locale}${path} with the API down: no critical or serious axe issue (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await prepare(page);
        await page.goto(`/${locale}${path}`);
        await expect(page.locator("main h1")).toBeVisible();
        await page.waitForLoadState("networkidle");
        await expectNoSeriousIssueInEachTheme(page);
      });
    }
  }
}
