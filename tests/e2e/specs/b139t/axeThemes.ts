import { expect, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { setTheme, themes } from "../themes";

/** No critical or serious axe issue (WCAG 2.2 A and AA) on the page in each theme, at 1280 and at 390 px. */
export async function noSeriousIssue(page: Page) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const theme of themes) {
      await setTheme(page, theme);
      expect(await seriousAxeTargets(page), `${width} ${theme}`).toEqual([]);
    }
  }
}
