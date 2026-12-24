import { expect } from "@playwright/test";

import { downPort } from "../b20t/down";
import { prepare } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { messages } from "../locale/texts";
import { locales, saveSettings, settingModes } from "../pages";
import { downPages } from "./downPages";
import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "./scan";

// B-138: the error state of each page that reads the API, in the API down run (down.config.ts).
test.skip(!downPort, "Only for the API down run (down.config.ts).");
test.use({ document404: true });

for (const width of widths) {
  for (const mode of settingModes) {
    for (const locale of locales) {
      for (const { path, errors, user, authOnly } of downPages) {
        test(`${width} px /${locale}${path} with the API down: no critical or serious axe issue (${mode.name})`, async ({ page }) => {
          await setWidth(page, width);
          if (user) await user(page);
          await saveSettings(page, mode.storage);
          await prepare(page);
          await page.goto(`${authOnly ? process.env.B138_AUTH_ONLY_URL : ""}/${locale}${path}`);
          for (const error of errors(messages[locale])) await expect(page.getByText(error).first()).toBeVisible();
          await page.waitForLoadState("networkidle");
          await expectNoSeriousIssueInEachTheme(page);
        });
      }
    }
  }
}
