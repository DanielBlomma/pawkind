import { expect, type Locator, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { texts, type Loc } from "../b75/shelter";
import { setTheme, themes } from "../themes";

/** The error state in the part: the status text and a Try again of 44 px, with no serious axe issue in each theme. */
export async function expectError(page: Page, part: Locator, locale: Loc, status: string) {
  await expect(part.getByRole("status").filter({ hasText: status })).toBeVisible();
  const box = await part.getByRole("button", { name: texts[locale].Browse.tryAgain }).boundingBox();
  expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  for (const theme of themes) {
    await setTheme(page, theme);
    expect(await seriousAxeTargets(page), theme).toEqual([]);
  }
}
