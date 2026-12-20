import { expect, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { expectSeen, expectTargets } from "./seen";
import { setTheme, themes } from "../../themes";

/** No critical or serious axe issue in each theme of the theme select. */
export async function expectAxeInThemes(page: Page, state: string) {
  for (const theme of themes) {
    await setTheme(page, theme);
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
