import { expect, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { setTheme, themes } from "../themes";

/** No critical or serious axe issue at 1280 and 390 CSS px in each theme (B-148 criterion 5). */
export async function expectNoAxe(page: Page) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of themes) {
      await setTheme(page, theme);
      expect(await seriousAxeTargets(page), `${width} ${theme}`).toEqual([]);
    }
  }
  await setTheme(page, themes[0]);
}
