import { expect, type Page } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../axeSteps";
import type { Locale } from "../campaignText";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { chip, countText, locales, status } from "./steps";

// K5: axe-core in each state of the list.
const states: { name: string; act: (page: Page, locale: Locale) => Promise<unknown> }[] = [
  { name: "all", act: async () => {} },
  { name: "filtered", act: (page, locale) => chip(page, locale, "medical").click() },
];

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const state of states) {
      test(`K5 /${locale} ${state.name} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.goto(`/${locale}`);
        await state.act(page, locale);
        await expect(status(page)).toHaveText(countText(locale, state.name === "all" ? 8 : 3));
        await expect(chip(page, locale, "")).toBeEnabled();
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
