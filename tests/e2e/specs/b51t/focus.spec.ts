import { expect } from "@playwright/test";

import { contrastRatio } from "../../../../packages/design-system/src/index";
import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { focusOf } from "../theme/focus";
import { hex } from "../theme/themeSteps";
import { setTheme } from "../themes";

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
      // B-168: a Tab for each control, and one to the body.
      const limit = (await page.locator("a[href], button, input, select, textarea, summary, [tabindex]").count()) + 1;
      const reached: string[] = [];
      let cycle = false;
      for (let i = 0; i < limit; i++) {
        await page.keyboard.press("Tab");
        const focus = await focusOf(page);
        const again = await page.evaluate(() => document.activeElement?.toggleAttribute("data-b51-seen") === false);
        if (!focus || again) {
          cycle = true;
          break;
        }
        reached.push(focus.name);
        expect.soft(focus.style, focus.name).not.toBe("none");
        expect.soft(focus.width, focus.name).toBeGreaterThanOrEqual(2);
        expect.soft(contrastRatio(hex(focus.colour), hex(focus.background)), focus.name).toBeGreaterThanOrEqual(3);
      }
      expect(cycle).toBe(true);
      expect(reached.length).toBeGreaterThan(0);
    });
  }
}
