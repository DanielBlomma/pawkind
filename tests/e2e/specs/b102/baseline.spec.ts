import { expect } from "@playwright/test";

import { shellModes } from "../b98t/shellModes";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { saveSettings } from "../pages";
import { headerLines } from "./headerLines";

type Nav = Record<string, string>;
const all = (nav: Nav) => [nav.discover, nav.shelters, nav.sponsors, nav.how];
const rowModes = shellModes.filter((mode) => !mode.name.includes("Simplified") && mode.name !== "all settings on");

// The cases with page links on the row of Donate. In Simplified view each link has its own row, and at 390 CSS px
// in ms (or with Larger text) Donate has its own row.
const cases = [
  ...rowModes.flatMap((mode) => ["en", "ms"].map((locale) => ({ width: 1280, mode, locale, row: all }))),
  { width: 390, mode: shellModes[0], locale: "en", row: (nav: Nav) => [nav.how] },
];

// B-102 criteria 2 and 5: the page links on the row of Donate have the baseline of the Donate text (1 px at most).
// Each header link stays at least 44 x 44 CSS px.
for (const { width, mode, locale, row } of cases) {
  test(`at ${width} CSS px (${mode.name}) in ${locale}, the nav text and the Donate text share a baseline`, async ({ page }) => {
    await saveSettings(page, mode.storage);
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/${locale}/help`);
    await page.evaluate(() => document.fonts.ready);
    const { links, donate, sizes } = await page.evaluate(headerLines);
    const onRow = links.filter((link) => link.top < donate.bottom && donate.top < link.bottom);
    expect(onRow.map((link) => link.name)).toEqual(row(messages(locale as "en").Nav));
    for (const link of onRow) {
      expect(Math.abs(link.baseline - donate.baseline), link.name).toBeLessThanOrEqual(1);
    }
    expect(sizes.filter((size) => size.width < 44 || size.height < 44)).toEqual([]);
  });
}
