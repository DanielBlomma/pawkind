import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { measure } from "./ring";
import { open } from "./walk";

/** B-168 K2: at 390, no text of the hero bar paints over the outline of the hero shelter link (no failed cross-section). */
test.use({ document404: true });

for (const theme of ["default", "high-contrast"]) {
  test(`K2 /en at 390 in theme ${theme}: the outline of the hero shelter link is free on each side`, async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    const decoder = await context.newPage();
    const limit = await open(page, theme);
    for (let i = 0; i < limit && !(await page.evaluate(() => document.activeElement?.matches(".hero-shelters"))); i++) {
      await page.keyboard.press("Tab");
    }
    const m = await measure(page, decoder);
    expect(m?.name, "Tab comes to the hero shelter link").toMatch(/shelters · /);
    expect(m?.css, "the CSS width of the outline").toBeGreaterThanOrEqual(2);
    expect(m?.failed, "cross-sections of the outline with no 2 adjacent pixels at 3:1").toBe(0);
  });
}
