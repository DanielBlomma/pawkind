import { expect } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../../axeSteps";
import { test } from "../../consoleErrors";
import { saveSettings, settingModes } from "../../pages";
import { openRejected } from "./rejected";

const confirm = { en: "Confirm simulated donation", ms: "Sahkan derma simulasi" };

// The review page with the error of the API has no critical or serious axe issue in each theme and setting mode.
for (const mode of settingModes) {
  for (const locale of ["en", "ms"] as const) {
    test(`/${locale} the review page with the rejected error passes axe in each theme (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await openRejected(page, locale, confirm[locale]);
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await optionValues(select);
      expect(themes.length).toBeGreaterThan(1);
      for (const theme of themes) {
        await select.selectOption(theme);
        expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
      }
    });
  }
}
