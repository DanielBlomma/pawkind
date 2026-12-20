import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { setTheme, themes } from "../themes";
import { locales } from "./model";

// K5 (B-71): no critical or serious axe issue on the help page with the new part, in en and ms, in each theme, with no
// setting and with all settings on.
for (const mode of settingModes) {
  for (const locale of locales) {
    test(`K5 /${locale}/help: no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.goto(`/${locale}/help`);
      await expect(page.getByRole("heading", { name: messages(locale).Help.extraHelpTitle })).toBeVisible();
      for (const theme of themes) {
        await setTheme(page, theme);
        expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
      }
    });
  }
}
