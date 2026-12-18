import { expect, type Page } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../axeSteps";

/** The critical and serious axe issues of the page in each theme of the theme select. */
export async function axeInEachTheme(page: Page) {
  const select = page.getByRole("banner").getByRole("combobox");
  const themes = await optionValues(select);
  expect(themes.length).toBeGreaterThan(1);
  for (const theme of themes) {
    await select.selectOption(theme);
    expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
  }
}
