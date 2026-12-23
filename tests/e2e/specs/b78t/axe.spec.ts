import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { locales, saveSettings, settingModes } from "../pages";
import { noSeriousAxeIssue } from "./axe";

// The not-found campaign page is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const path of prototypePages) {
      test(`/${locale}${path} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await prepare(page);
        await page.goto(`/${locale}${path}`);
        await expect(page.locator("main h1")).toBeVisible();
        if (path === "/shelters/demo" && mode.name === "standard") await proof(page, locale === "en" ? "k3" : "k3-ms");
        await noSeriousAxeIssue(page);
      });
    }
  }
}
