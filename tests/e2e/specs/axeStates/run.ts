import { expect } from "@playwright/test";

import { prepare } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { messages } from "../locale/texts";
import { locales, saveSettings, settingModes } from "../pages";
import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "./scan";
import type { State } from "./state";

/** B-138: one test for each state, width, locale and settings mode, as axe.spec.ts does for each page. */
export function scanStates(states: State[]) {
  for (const width of widths) {
    for (const mode of settingModes) {
      for (const locale of locales) {
        for (const state of states) {
          test(`${width} px /${locale}${state.path}, ${state.name}: no critical or serious axe issue (${mode.name})`, async ({ page }) => {
            await setWidth(page, width);
            if (state.user) await state.user(page);
            await saveSettings(page, mode.storage);
            if (!state.emptyTab) await prepare(page);
            await page.goto(`/${locale}${state.path}`);
            await expect(page.locator("main h1")).toBeVisible();
            // The controls work only after the hydration.
            await page.waitForLoadState("networkidle");
            await state.act(page, messages[locale]);
            // A late render of a page that still loads can lose the theme attribute.
            if (!state.holds) await page.waitForLoadState("networkidle");
            await expectNoSeriousIssueInEachTheme(page);
          });
        }
      }
    }
  }
}
