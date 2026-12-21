import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { chip } from "../b7/steps";
import { test } from "../consoleErrors";
import { seeAllCards } from "../seeAll";
import { setTheme, themes } from "../themes";

// B-96 criterion 4: Discover has no critical or serious axe issue at 1280 and 390, in en and ms, in each theme
// (default and high contrast), in three states: the first view, a chip selected, and All with all cards.
for (const locale of ["en", "ms"] as const) {
  for (const width of [1280, 390]) {
    test(`/${locale} at ${width}: Discover has no critical or serious axe issue`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      const states = {
        first: async () => {},
        chip: () => chip(page, locale, "medical").click(),
        all: async () => {
          await chip(page, locale, "").click();
          await seeAllCards(page);
        },
      };
      for (const [state, open] of Object.entries(states)) {
        await open();
        for (const theme of themes) {
          await setTheme(page, theme);
          expect.soft(await seriousAxeTargets(page), `${state}, theme ${theme}`).toEqual([]);
        }
      }
    });
  }
}
