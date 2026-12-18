import { expect, type Page } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../../axeSteps";
import { expectSeen, expectTargets } from "./seen";

/** No critical or serious axe issue in each theme of the theme select. */
export async function expectAxeInThemes(page: Page, state: string) {
  const select = page.getByRole("banner").getByRole("combobox");
  const themes = await optionValues(select);
  expect(themes.length).toBeGreaterThan(1);
  for (const theme of themes) {
    await select.selectOption(theme);
    expect(await seriousAxeTargets(page), `${state}, theme ${theme}`).toEqual([]);
  }
}

/** The error of the review page: the text, seen, 44×44 controls, and axe in each theme. */
export async function expectReviewError(page: Page, text: string, state: string) {
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toHaveText(text);
  await expectSeen(alert);
  await expectTargets(page);
  await expectAxeInThemes(page, state);
}
