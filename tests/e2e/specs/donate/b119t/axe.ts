import { expect, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { setTheme, themes } from "../../themes";

/** No critical or serious axe issue in each theme, and no horizontal scroll (B-119 K5). */
export async function noAxeIssue(page: Page, name: string) {
  for (const theme of themes) {
    await setTheme(page, theme);
    expect(await seriousAxeTargets(page), `${name}, theme ${theme}`).toEqual([]);
  }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(wide, `${name}: horizontal scroll`).toBe(false);
}
