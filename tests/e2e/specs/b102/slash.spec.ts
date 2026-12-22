import { expect } from "@playwright/test";

import { shellModes } from "../b98t/shellModes";
import { test } from "../consoleErrors";
import { locales, saveSettings } from "../pages";
import { inkCentres } from "./ink";

/** In the browser: the box of the language list and the left and right of the EN and BM texts. */
function languageBoxes() {
  const list = document.querySelector("header .shell-language ul")!.getBoundingClientRect();
  const texts = [...document.querySelectorAll("header .shell-language a")].map((link) => {
    const range = document.createRange();
    range.selectNodeContents(link.firstChild!);
    const { left, right } = range.getBoundingClientRect();
    return [left - list.left, right - list.left] as [number, number];
  });
  return { list: { x: list.left, y: list.top - 8, width: list.width, height: list.height + 16 }, texts };
}

test.use({ deviceScaleFactor: 2 });

// B-102 criterion 3: the ink of the "/" is centred on the ink of EN and of BM (1 px at most), in each setting mode.
for (const width of [1280, 390]) {
  for (const mode of shellModes) {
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
