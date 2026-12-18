import { expect, type Page } from "@playwright/test";

import { contrastPairs, contrastRatio, type ThemeName } from "../../../../packages/design-system/src/index";
import { renderedPairs } from "./renderedPairs";
import { showSpecimens } from "./specimens";
import { hex, selectTheme, tokensOf } from "./themeSteps";

// A text must be in the list as a text pair. A text pair also covers an icon or a border (4.5:1 is more than 3:1).
const listedKinds = { text: ["text"], "large-text": ["text", "large-text"], ui: ["text", "large-text", "ui"] };

/** K1 K2: each rendered colour pair of the open page is in the contrast list and has the contrast of its use. */
export async function expectListedContrast(page: Page, theme: ThemeName) {
  await selectTheme(page, theme);
  await showSpecimens(page);
  const buttons = page.locator("main form").getByRole("button");
  if (await buttons.count()) await buttons.last().click(); // The status after a submit.

  const problems: string[] = [];
  for (const pair of await renderedPairs(page)) {
    const foreground = hex(pair.foreground);
    const background = hex(pair.background);
    const ratio = contrastRatio(foreground, background);
    const minimum = pair.kind === "text" ? 4.5 : 3;
    const fgTokens = tokensOf(theme, foreground);
    const bgTokens = tokensOf(theme, background);
    const kinds = listedKinds[pair.kind];
    const listed = contrastPairs.some(
      (listedPair) =>
        fgTokens.includes(listedPair.foreground) && bgTokens.includes(listedPair.background) && kinds.includes(listedPair.kind),
    );
    if (ratio < minimum) problems.push(`${pair.kind} ${foreground} on ${background} is ${ratio.toFixed(2)}:1 at ${pair.where}`);
    if (!listed) problems.push(`${pair.kind} ${foreground} [${fgTokens}] on ${background} [${bgTokens}] is not in contrastPairs at ${pair.where}`);
  }
  expect([...new Set(problems)]).toEqual([]);
}
