import { expect } from "@playwright/test";

import { inkCentres } from "../b102/ink";
import { languageBoxes } from "../b102/languageBoxes";
import { headerLines } from "../b102/headerLines";
import { test } from "../consoleErrors";
import { locales } from "../pages";

// B-102 criteria 2 and 3 with a dark colour scheme of the OS (the app has no dark theme, so the page stays light).
// The page links on the row of Donate share its baseline, and the "/" is centred on EN and BM (1 px at most).
test.use({ colorScheme: "dark", deviceScaleFactor: 2 });

for (const width of [1280, 390, 320]) {
  for (const locale of locales) {
    test(`dark OS scheme at ${width} CSS px in ${locale}: baselines and the "/"`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/help`);
      await page.evaluate(() => document.fonts.ready);
      const { links, donate } = await page.evaluate(headerLines);
      const onRow = links.filter((link) => link.top < donate.bottom && donate.top < link.bottom);
      // 4 links share the row at 1280, How it works at 390 in en; else Donate has its own row.
      expect(onRow).toHaveLength(width === 1280 ? 4 : width === 390 && locale === "en" ? 1 : 0);
      for (const link of onRow) expect(Math.abs(link.baseline - donate.baseline), link.name).toBeLessThanOrEqual(1);
      const { list, texts } = await page.evaluate(languageBoxes);
      const png = (await page.screenshot({ clip: list })).toString("base64");
      const ranges: [number, number][] = [texts[0], [texts[0][1], texts[1][0]], texts[1]];
      const [en, slash, bm] = await page.evaluate(inkCentres, { png, ranges, scale: 2 });
      expect(Math.abs(slash - en), `"/" ${slash}, EN ${en}`).toBeLessThanOrEqual(1);
      expect(Math.abs(slash - bm), `"/" ${slash}, BM ${bm}`).toBeLessThanOrEqual(1);
    });
  }
}
