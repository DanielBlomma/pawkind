import { expect, test } from "@playwright/test";

import { saveSettings, settingModes } from "../pages";
import { setTheme, themes } from "../themes";
import { seriousIssues } from "./axe";
import { cases } from "./cases";

for (const mode of settingModes) {
  for (const { path } of cases) {
    test(`${path} 404 page has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.goto(path);
      // First the page as it loads (this finds html-has-lang), then each theme of the Theme select on Settings.
      expect(await seriousIssues(page)).toEqual([]);
      for (const theme of themes) {
        await setTheme(page, theme);
        expect(await seriousIssues(page), `theme ${theme}`).toEqual([]);
      }
    });
  }
}
