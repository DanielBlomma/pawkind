import { expect, type Page } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../axeSteps";
import { type Locale, messages } from "../campaignText";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { countText, locales, search, select, status } from "./steps";

// K5: axe-core in each state of the list.
const states: { name: string; act: (page: Page, locale: Locale) => Promise<unknown> }[] = [
  { name: "filtered", act: (page, locale) => select(page, locale, "speciesLabel").selectOption("cat") },
  { name: "no result", act: (page, locale) => search(page, locale).fill("zebra") },
];

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const state of states) {
      test(`K5 /${locale} ${state.name} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.goto(`/${locale}`);
        await state.act(page, locale);
        if (state.name === "no result") await expect(page.getByRole("button", { name: messages(locale).Browse.clear })).toBeVisible();
        else await expect(status(page)).toHaveText(countText(locale, 3));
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
