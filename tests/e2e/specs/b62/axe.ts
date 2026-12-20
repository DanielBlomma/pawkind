import { expect, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { setTheme, themes } from "../themes";

/** The critical and serious axe issues of the page in each theme of the theme select. */
export async function axeInEachTheme(page: Page) {
  for (const theme of themes) {
    await setTheme(page, theme);
    expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
  }
}
