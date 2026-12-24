import { expect } from "@playwright/test";

import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { focusOf } from "../theme/focus";
import { setTheme } from "../themes";
import { expectOutline, tabLimit } from "./tabStops";

/**
 * B-51 edge case of criteria 3 and 4: each control that the keyboard reaches on each page has a focus outline of
 * 2 CSS px or more with 3:1 or more on the background behind it, also in the dark sections, in each theme.
 */
test.use({ document404: true });

for (const theme of ["default", "high-contrast"]) {
  for (const path of prototypePages) {
    test(`/en${path}: each Tab stop has a visible focus outline in theme ${theme}`, async ({ page }) => {
      await prepare(page);
      await page.goto(`/en${path}`);
      await expect(page.locator("main h1")).toBeVisible();
      await setTheme(page, theme);
      await page.locator("body").click({ position: { x: 1, y: 1 } });
      const limit = await tabLimit(page);
      const reached: string[] = [];
      let cycle = false;
      for (let i = 0; i < limit; i++) {
        await page.keyboard.press("Tab");
        const focus = await focusOf(page);
        // The same element again: the Tab order went back to the start of the page.
        const again = await page.evaluate(() => document.activeElement?.toggleAttribute("data-b51-seen") === false);
        if (!focus || again) {
          cycle = true;
          break;
        }
        reached.push(focus.name);
        expectOutline(focus);
      }
      // The Tab order went through all of the page, and each control had an outline.
      expect(cycle).toBe(true);
      expect(reached.length).toBeGreaterThan(0);
    });
  }
}
