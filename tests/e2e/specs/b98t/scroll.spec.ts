import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { freshSettings, opensAtTop, scrolled } from "./headerState";
import { headerLink, links, long, modes } from "./scrollCases";

// B-98 criteria 1 and 7, B-103 criteria 1 and 2: each header page link opens the page at scrollY 0 with the full paw
// and PawKind: after a check of the settings in Settings (on f251de2: 19 px in en and 49 px in ms at 390 with both
// settings), from the bottom of a long page, and from a long page with the link at the top edge of the viewport. The
// EN/BM link opens the other language at the top too, and the link of the open page goes to the top of that page.
for (const width of [390, 1280]) {
  for (const [mode, boxes] of modes) {
    for (const locale of locales) {
      test(`at ${width} CSS px (${mode}) in ${locale}, each header link opens the page at the top`, async ({ page }) => {
        test.setTimeout(120_000);
        await page.setViewportSize({ width, height: 900 });
        const { Settings } = messages(locale);
        for (const item of links) {
          const { link, to } = headerLink(page, locale, item);
          await freshSettings(page, locale);
          for (const box of boxes) await page.getByRole("checkbox", { name: Settings[box] }).check();
          await opensAtTop(page, link, to("/settings"));
          await scrolled(page, `/${locale}${long}`);
          await opensAtTop(page, link, to(long));
          await scrolled(page, `/${locale}${long}`, link);
          await opensAtTop(page, link, to(long));
        }
        await scrolled(page, `/${locale}`);
        await opensAtTop(page, headerLink(page, locale, links[1]).link, `/${locale}`);
      });
    }
  }
}
