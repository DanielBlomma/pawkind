import { expect } from "@playwright/test";

import { contrastRatio } from "../../../../packages/design-system/src/contrast";
import { locales } from "../b75/shelter";
import { pictures } from "../b75t/proof";
import { test } from "../consoleErrors";
import { setTheme } from "../themes";
import { readBars } from "./bars";

// B-200: the bars of the map card have a clear fill and track in high contrast, and keep their default colours.
const drawn = {
  default: { fill: "#e3a93b", track: "#2c4e3f" },
  "high-contrast": { fill: "#000000", track: "#e0e0e0" },
};

for (const locale of locales) {
  for (const width of [1280, 390]) {
    for (const [theme, { fill, track }] of Object.entries(drawn)) {
      test(`/${locale} ${width} ${theme}: the fill and the track of each map card bar`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}`, { waitUntil: "networkidle" });
        await setTheme(page, theme);
        const bars = await readBars(page);
        const empty = bars.filter(({ percent }) => percent === 0);
        const partly = bars.filter(({ percent }) => percent > 0 && percent < 100);
        expect(empty.length, "a campaign with 0%").toBeGreaterThan(0);
        expect(partly.length, "a campaign with a part").toBeGreaterThan(0);
        for (const { colours } of empty) expect(new Set(colours)).toEqual(new Set([track]));
        for (const { percent, colours } of partly) {
          expect([colours[0], colours.at(-1)], `the ends of the bar with ${percent}%`).toEqual([fill, track]);
          expect(contrastRatio(colours[0], colours.at(-1)!)).toBeGreaterThanOrEqual(3);
        }
        if (locale === "en" && width === 1280) await pictures(page, `bars-${theme}`, page.locator("#map .map-card"));
      });
    }
  }
}
