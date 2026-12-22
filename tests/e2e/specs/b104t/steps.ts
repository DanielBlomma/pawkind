import type { Locator, Page } from "@playwright/test";

import { settings } from "../../../../apps/web/lib/settings";
import { saveSettings } from "../pages";

const { largeText: l, simplified: s, contrast: c } = settings;
/** The setting modes of B-104. The app has no dark theme, so "dark OS scheme" is the dark colour scheme of the OS. */
export const modes = [
  ["standard", {}],
  ["Larger text", { [l.key]: l.on }],
  ["Simplified view", { [s.key]: s.on }],
  ["High contrast", { [c.key]: c.on }],
  ["dark OS scheme", {}],
] as const;

/** Opens the page in the mode, then presses Tab (keyboard only) until the footer link has focus. Gives the Tab count. */
export async function tabToFooterLink(page: Page, path: string, mode: (typeof modes)[number], name: string) {
  if (mode[0] === "dark OS scheme") await page.emulateMedia({ colorScheme: "dark" });
  await saveSettings(page, mode[1]);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  for (let tabs = 1; tabs <= 200; tabs++) {
    await page.keyboard.press("Tab");
    const found = await page.evaluate(
      (text) => !!document.activeElement?.closest("footer") && document.activeElement.textContent?.trim() === text,
      name,
    );
    if (found) return tabs;
  }
  throw new Error(`Tab did not reach the footer link ${name}`);
}

/** Presses Tab until the Theme select or an element in the footer has focus (max 40). Gives the Tab count. */
export async function tabToTheme(page: Page, theme: Locator) {
  for (let tabs = 1; tabs <= 40; tabs++) {
    await page.keyboard.press("Tab");
    if (await theme.evaluate((select) => select === document.activeElement)) return tabs;
    if (await page.evaluate(() => !!document.activeElement?.closest("footer"))) return tabs;
  }
  return 40;
}
