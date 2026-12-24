import { expect, type Locator, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { setTheme, themes } from "../themes";

/**
 * No critical or serious axe issue (WCAG 2.2 A and AA) on the page in each theme, at 1280 and at 390 px. Before each
 * scan, the kit is open and visible, and `shown` (the message or the post of the state under test) has its exact text.
 */
export async function noSeriousIssue(page: Page, kit: Locator, shown: Locator, text: string) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const theme of themes) {
      await setTheme(page, theme);
      await expect(kit).toHaveJSProperty("open", true);
      await expect(kit.locator("summary")).toBeVisible();
      await expect(shown).toBeVisible();
      await expect(shown).toHaveText(text);
      expect(await seriousAxeTargets(page), `${width} ${theme}`).toEqual([]);
    }
  }
}
