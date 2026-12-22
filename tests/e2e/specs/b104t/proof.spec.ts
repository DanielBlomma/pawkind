import { expect } from "@playwright/test";

import { view } from "../b102t/proofParts";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { focusState } from "./focusState";
import { modes, tabToFooterLink, tabToTheme } from "./steps";

/** In the browser: a dashed box over the focused element. It does not take the focus. */
const markFocus = () => {
  const { top, left, width, height } = document.activeElement!.getBoundingClientRect();
  const box = document.body.appendChild(document.createElement("div"));
  box.style.cssText = `position:fixed;top:${top}px;left:${left}px;width:${width}px;height:${height}px;
    outline:3px dashed #d0008f;outline-offset:-3px;pointer-events:none;z-index:99`;
};

// The B-104 proof pictures (with BEVIS_DIR): k1 after Enter on the footer link Settings, with a box on the focused
// main, and k2 after the next Tab, with the outline of the Theme select.
for (const [locale, width] of [["ms", 390], ["en", 1280]] as const) {
  test(`B-104 proof pictures k1 and k2 in ${locale} at ${width} x 900 CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const tabs = await tabToFooterLink(page, `/${locale}/help`, modes[0], messages(locale).Nav.settings);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    await page.waitForTimeout(500);
    console.log(`${locale} ${width}: ${tabs} Tabs, then Enter: ${JSON.stringify(await page.evaluate(focusState))}`);
    await page.evaluate(markFocus);
    await view(page, `k1-${width}`);
    await page.evaluate(() => document.body.lastElementChild!.remove());
    const theme = page.getByRole("combobox", { name: messages(locale).Header.theme });
    const themeTabs = await tabToTheme(page, theme);
    await expect(theme).toBeFocused();
    console.log(`${locale} ${width}: ${themeTabs} Tabs: ${JSON.stringify(await page.evaluate(focusState))}`);
    await view(page, `k2-${width}`);
  });
}
