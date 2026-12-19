import { expect, type Page } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../axeSteps";
import { allIds, chip, expectList, locales } from "../b7/steps";
import type { Locale } from "../campaignText";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";

// K3 (B-59): axe-core with the chips in en and ms, in each theme, with no setting and with all settings on.
const states = [
  { name: "All selected", act: async () => {}, ids: allIds },
  {
    name: "Medical care selected",
    act: (page: Page, locale: Locale) => chip(page, locale, "medical").press("Enter"),
    ids: ["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"],
  },
];

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const state of states) {
      test(`K3 /${locale} ${state.name}: no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.goto(`/${locale}`);
        await expect(chip(page, locale, "")).toBeEnabled();
        await state.act(page, locale);
        await expectList(page, locale, state.ids);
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
