import { expect, type Page } from "@playwright/test";

import { contrastRatio, type ThemeName } from "../../../../packages/design-system/src/index";
import { listedPair } from "./listed";
import type { Pair } from "./pair";
import { renderedPairs } from "./renderedPairs";
import { showSpecimens } from "./specimens";
import { hex, selectTheme } from "./themeSteps";

/** K1 K2: each rendered colour pair of the open page is in the contrast list and has the contrast of its use. */
export async function expectListedContrast(page: Page, theme: ThemeName) {
  await selectTheme(page, theme);
  await showSpecimens(page);
  const buttons = page.locator("main form").getByRole("button");
  if (await buttons.count()) await buttons.last().click(); // The status after a submit.

  expect(contrastProblems(theme, await renderedPairs(page))).toEqual([]);
}

/** The pairs with too little contrast on the measured background, and the pairs that are not in the list (B-79). */
export function contrastProblems(theme: ThemeName, pairs: Pair[]) {
  const problems: string[] = [];
  for (const pair of pairs) {
    const foreground = hex(pair.foreground);
    const background = hex(pair.background);
    const measured = hex(pair.measured ?? pair.background);
    const ratio = contrastRatio(foreground, measured);
    const minimum = pair.kind === "text" ? 4.5 : 3;
    const { listed, fgTokens, bgTokens } = listedPair(theme, foreground, background, pair.kind);
    if (ratio < minimum) problems.push(`${pair.kind} ${foreground} on ${measured} is ${ratio.toFixed(2)}:1 at ${pair.where}`);
    if (!listed) problems.push(`${pair.kind} ${foreground} [${fgTokens}] on ${background} [${bgTokens}] is not in contrastPairs at ${pair.where}`);
  }
  return [...new Set(problems)];
}
