import { expect, type Browser, type Locator, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { picture } from "../b19t/steps";
import { axeInEachTheme } from "../b62/axe";
import { expectSeen } from "../b158t/seen";
import { setTheme, themes } from "../themes";
import { readDemo } from "../demoStore";
import { lunaCard, resetButton, updateOnDashboard } from "./steps";

/**
 * All checks of one state first: axe in each theme, then in the default theme at 1280 and 390 CSS px, each locator of
 * seen is seen. Only then the proof pictures kN-1280 and kN-390 (en).
 */
export async function proveDashboard(page: Page, locale: Loc, name: string, seen: Locator[]) {
  // The browser reads the demo store after the load: wait for each locator first.
  for (const locator of seen) await expect(locator).toHaveCount(1);
  await axeInEachTheme(page);
  await setTheme(page, themes[0]);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const locator of seen) await expectSeen(locator);
    if (locale === "en") await picture(page, `${name}-${width}`);
  }
}

/**
 * A second browser opens the demo shelter dashboard after the sends: it has the start state, with no demo campaign and
 * no demo update (criterion 5).
 */
export async function proveOtherBrowser(browser: Browser, baseURL: string | undefined, locale: Loc, update: string) {
  const other = await browser.newContext({ baseURL });
  const page = await other.newPage();
  await page.goto(`/${locale}/shelters/demo`);
  await expect(resetButton(page, locale)).toBeEnabled();
  expect(await readDemo(page)).toEqual({ campaigns: [], updates: [] });
  await expect(lunaCard(page)).toHaveCount(0);
  await expect(updateOnDashboard(page, update)).toHaveCount(0);
  await proveDashboard(page, locale, "k5", [resetButton(page, locale)]);
  await other.close();
}
