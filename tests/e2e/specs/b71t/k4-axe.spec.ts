import { expect } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../axeSteps";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { labelGroups, labelText, locales, modelApp } from "./model";

// K4 (B-71): no critical or serious axe issue on the pages with the label, in en and ms, in each theme, with no
// setting and with all settings on.
for (const mode of settingModes) {
  for (const locale of locales) {
    for (const where of ["Discover", "the labelled campaign page"]) {
      test(`K4 /${locale} ${where} with the label: no critical or serious axe issue (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        const { labelled } = await labelGroups(locale);
        const path = where === "Discover" ? "" : `/campaigns/${labelled[0].id}`;
        await page.goto(`${modelApp}/${locale}${path}`);
        await expect(page.getByText(labelText(locale), { exact: true }).first()).toBeVisible();
        const themes = page.getByRole("banner").getByRole("combobox");
        const values = await optionValues(themes);
        expect(values.length).toBeGreaterThan(1);
        for (const theme of values) {
          await themes.selectOption(theme);
          expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}
