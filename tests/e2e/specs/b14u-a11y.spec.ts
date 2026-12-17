import { expect, test } from "@playwright/test";

import { saveSettings, settingModes } from "./pages";
import { locales } from "./b14u";
import { axeIssues } from "./b14u-axe";
import { eachState } from "./b14u-steps";

// B-14 K5: axe finds no critical or serious issue on the update pages, in en and ms, in each theme and settings mode.
for (const locale of locales) {
  for (const mode of settingModes) {
    test(`${locale}: the update pages have no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await eachState(page, locale, async (state) => {
        const { themes, issues } = await axeIssues(page);
        expect(themes).toBeGreaterThan(1);
        expect(issues, state).toEqual([]);
      });
    });
  }
}
