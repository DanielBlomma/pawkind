import { expect, type Page } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../axeSteps";
import { saveSettings } from "../pages";

/** K5: the page has no critical or serious axe issue in each theme of the theme select. */
export async function expectNoAxeIssueInEachTheme(page: Page, path: string, storage: Record<string, string>) {
  await saveSettings(page, storage);
  await page.goto(path);
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  const select = page.getByRole("banner").getByRole("combobox");
  const themes = await optionValues(select);
  expect(themes.length).toBeGreaterThan(1);
  for (const theme of themes) {
    await select.selectOption(theme);
    expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
  }
}
