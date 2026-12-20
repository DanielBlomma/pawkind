import { expect, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { saveSettings } from "../pages";
import { setTheme, themes } from "../themes";

/** K5: the page has no critical or serious axe issue in each theme of the theme select. */
export async function expectNoAxeIssueInEachTheme(page: Page, path: string, storage: Record<string, string>) {
  await saveSettings(page, storage);
  await page.goto(path);
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  for (const theme of themes) {
    await setTheme(page, theme);
    expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
  }
}
