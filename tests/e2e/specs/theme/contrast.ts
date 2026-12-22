import { expect, type Page } from "@playwright/test";

import { contrastRatio, type ThemeName } from "../../../../packages/design-system/src/index";
import { blend } from "./blend";
import { listedPair } from "./listed";
import type { Pair } from "./pair";
import { renderedPairs } from "./renderedPairs";
import { showSpecimens } from "./specimens";
import { hex, selectTheme } from "./themeSteps";

/** K1 K2: each rendered colour pair of the open page is in the contrast list and has the contrast of its use. */
export async function expectListedContrast(page: Page, theme: ThemeName) {
  await selectTheme(page, theme);
  await showSpecimens(page);
  // The status after a submit. A review page stays as it is: its submit opens the receipt page (B-79).
  const buttons = page.locator("main form").getByRole("button");
  const review = new URL(page.url()).pathname.endsWith("/review");
  if (!review && (await buttons.count())) await buttons.last().click();

  expect(contrastProblems(theme, await renderedPairs(page))).toEqual([]);
}

/** The pairs with too little contrast as the browser paints them, and the pairs not in the list. */
export function contrastProblems(theme: ThemeName, pairs: Pair[]) {
  const problems: string[] = [];
  for (const pair of pairs) {
    const foreground = hex(pair.foreground);
    const background = hex(pair.background);
    const measured = hex(pair.measured ?? pair.background);
    const painted = blend(foreground, measured, pair.opacity);
    const ratio = contrastRatio(painted, measured);
    const minimum = pair.kind === "text" ? 4.5 : 3;
    const { listed, fgTokens, bgTokens } = listedPair(theme, foreground, background, pair.kind);
    if (ratio < minimum) problems.push(`${pair.kind} ${painted} on ${measured} is ${ratio.toFixed(2)}:1 at ${pair.where}`);
    if (!listed) problems.push(`${pair.kind} ${foreground} [${fgTokens}] on ${background} [${bgTokens}] is not in contrastPairs at ${pair.where}`);
  }
  return [...new Set(problems)];
}
