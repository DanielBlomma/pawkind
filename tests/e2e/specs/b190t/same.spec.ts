import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { selectTheme, widths } from "../theme/themeSteps";
import { drawn, hex } from "./picture";
import { places } from "./places";

// B-190: the bars of the other pages keep their colours. These tests pass before and after the change.
for (const { name, go, item, bar, colours, contrast } of places) {
  for (const width of widths) {
    test(`${name} at ${width}: the bar has the same colours as before`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await go(page);
      // Milo has 24 %: the pixel at 10 % is the fill, and the pixel at 60 % is the track.
      const measured = async () => {
        const { rows, left, right, top, bottom } = await drawn(page, page.locator(item).locator(bar).first());
        const at = (part: number) => hex(rows[Math.floor((top + bottom) / 2)][Math.floor(left + (right - left) * part)]);
        return { track: at(0.6), fill: at(0.1) };
      };
      await selectTheme(page, "default");
      expect(await measured()).toEqual(colours);
      if (!contrast) return;
      await selectTheme(page, "high-contrast");
      expect(await measured()).toEqual(contrast);
    });
  }
}
