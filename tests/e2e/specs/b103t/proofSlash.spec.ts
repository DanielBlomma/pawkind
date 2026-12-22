import { settings } from "../../../../apps/web/lib/settings";
import { header } from "../b102t/proofParts";
import { inkCentres } from "../b102/ink";
import { languageBoxes } from "../b102/languageBoxes";
import { test } from "../consoleErrors";
import { locales, saveSettings } from "../pages";

// The B-103 criterion 3 numbers: the ink centre of EN, "/" and BM (CSS px from the top of the clip) in the standard
// view, Simplified view, and Larger text with Simplified view. k3 is the header in the last mode (with BEVIS_DIR).
test.use({ deviceScaleFactor: 2 });

const { largeText: l, simplified: s } = settings;
const modes = [
  ["standard", {}],
  ["Simplified view", { [s.key]: s.on }],
  ["Larger text and Simplified view", { [l.key]: l.on, [s.key]: s.on }],
] as const;

for (const width of [1280, 390]) {
  for (const [mode, storage] of modes) {
    for (const locale of locales) {
      test(`the "/" numbers at ${width} CSS px (${mode}) in ${locale}`, async ({ page }) => {
        await saveSettings(page, storage);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/help`);
        await page.evaluate(() => document.fonts.ready);
        const { list, texts } = await page.evaluate(languageBoxes);
        const png = (await page.screenshot({ clip: list })).toString("base64");
        const ranges: [number, number][] = [texts[0], [texts[0][1], texts[1][0]], texts[1]];
        const [en, slash, bm] = await page.evaluate(inkCentres, { png, ranges, scale: 2 });
        console.log(`NUMBERS ${width} ${mode} ${locale}: EN ${en}, "/" ${slash}, BM ${bm}`);
        if (mode === modes[2][0] && locale === (width === 390 ? "ms" : "en")) await header(page, `k3-${width}`);
      });
    }
  }
}
