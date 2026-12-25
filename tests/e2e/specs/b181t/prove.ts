import { expect, type Browser, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { picture } from "../b19t/steps";
import { axeEachTheme } from "../b13t-axe";
import { setTheme, themes } from "../themes";
import { lunaCard, resetButton } from "./steps";

/** The proof pictures kN-1280 and kN-390 (en, default theme), then axe in each theme, back in the default theme. */
export async function proveDashboard(page: Page, locale: Loc, name: string) {
  if (locale === "en") {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await picture(page, `${name}-${width}`);
    }
  }
  await axeEachTheme(page);
  await setTheme(page, themes[0]);
}

/** A second browser opens the demo shelter dashboard: it has the start state, with no demo campaign (criterion 5). */
export async function proveOtherBrowser(browser: Browser, baseURL: string | undefined, locale: Loc) {
  const other = await browser.newContext({ baseURL });
  const page = await other.newPage();
  await page.goto(`/${locale}/shelters/demo`);
  await expect(resetButton(page, locale)).toBeEnabled();
  await expect(lunaCard(page)).toHaveCount(0);
  await proveDashboard(page, locale, "k5");
  await other.close();
}
