import { expect } from "@playwright/test";

import { settings } from "../../../../apps/web/lib/settings";
import { headerSizes } from "../b98t/headerState";
import { coveredPoints, notAccepted } from "../b102t/coveredPoints";
import { test } from "../consoleErrors";
import { locales, saveSettings } from "../pages";

// B-103 criterion 4: with Larger text, Simplified view or both, each of the 8 header links is 44 x 44 CSS px or more,
// and a tap in its middle and 1 CSS px inside each edge reaches it (only the EN edge of #3136 is accepted).
test.use({ hasTouch: true });

const { largeText: l, simplified: s } = settings;
const modes = [
  ["Larger text and Simplified view", { [l.key]: l.on, [s.key]: s.on }],
  ["Larger text", { [l.key]: l.on }],
  ["Simplified view", { [s.key]: s.on }],
] as const;

for (const width of [1280, 390]) {
  for (const [mode, storage] of modes) {
    for (const locale of locales) {
      test(`at ${width} CSS px (${mode}) in ${locale}, each header touch area is 44 x 44 or more`, async ({ page }) => {
        await saveSettings(page, storage);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/help`);
        await page.evaluate(() => document.fonts.ready);
        const sizes = await page.evaluate(headerSizes);
        expect(sizes).toHaveLength(8);
        for (const [name, size] of sizes) expect(size, `${name}`).toBeGreaterThanOrEqual(44);
        expect(notAccepted(await page.evaluate(coveredPoints))).toEqual([]);
      });
    }
  }
}
