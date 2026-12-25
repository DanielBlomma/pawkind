import { expect, type Locator, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { applyTheme, themes } from "../themes";

/** No critical or serious axe issue on the page in each theme at 1280 and 390, with this text in the two notes. */
export async function scan(page: Page, notes: Locator[], said: string[]) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const theme of themes) {
      await applyTheme(page, theme);
      for (const [index, note] of notes.entries()) await expect(note).toHaveText(said[index]);
      expect(await seriousAxeTargets(page), `${said[0]} ${width} ${theme}`).toEqual([]);
    }
  }
}
