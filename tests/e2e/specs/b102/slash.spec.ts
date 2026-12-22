import { expect } from "@playwright/test";

import { settings } from "../../../../apps/web/lib/settings";
import { shellModes } from "../b98t/shellModes";
import { test } from "../consoleErrors";
import { locales, saveSettings } from "../pages";
import { inkCentres } from "./ink";
import { languageBoxes } from "./languageBoxes";

test.use({ deviceScaleFactor: 2 });

const { largeText: l, simplified: s } = settings;
const modes = [...shellModes, { name: "Larger text and Simplified view", storage: { [l.key]: l.on, [s.key]: s.on } }];

// B-102 criterion 3 and T3: the ink of the "/" is centred on the ink of EN and of BM (1 px at most), in each mode,
// also at 320 CSS px (the tester).
for (const width of [1280, 390, 320]) {
  for (const mode of modes) {
    for (const locale of locales) {
      test(`at ${width} CSS px (${mode.name}) in ${locale}, the "/" is centred on EN and BM`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/help`);
        await page.evaluate(() => document.fonts.ready);
        const { list, texts } = await page.evaluate(languageBoxes);
        const png = (await page.screenshot({ clip: list })).toString("base64");
        const ranges: [number, number][] = [texts[0], [texts[0][1], texts[1][0]], texts[1]];
        const [en, slash, bm] = await page.evaluate(inkCentres, { png, ranges, scale: 2 });
        expect(Math.abs(slash - en), `"/" ${slash}, EN ${en}`).toBeLessThanOrEqual(1);
        expect(Math.abs(slash - bm), `"/" ${slash}, BM ${bm}`).toBeLessThanOrEqual(1);
      });
    }
  }
}
