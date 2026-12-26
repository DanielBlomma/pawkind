import { expect } from "@playwright/test";

import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "../axeStates/scan";
import { tablePhoto } from "../b122t/see";
import { locales } from "../b12t";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { endRead, holdReads } from "./slow";
import { expectBusy, expectTips, step1 } from "./step1";

// K5: axeStates scans step 1 with the tips. This test scans the busy state, and checks that the live region is one
// element from the start and gets the tips as one text, so a screen reader announces them in their sequence.
for (const width of widths) {
  for (const locale of locales) {
    test(`${width} px ${locale}: K5 the busy state has no serious axe issue, and one live region gets the tips`, async ({ page }) => {
      const s = step1(page, locale);
      await setWidth(page, width);
      await holdReads(page);
      await page.goto(`/${locale}/shelters/new`);
      await expect(s.live).toHaveText("");
      const region = await s.live.elementHandle();
      await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
      await expectBusy(s);
      await expectNoSeriousIssueInEachTheme(page);
      await endRead(page);
      await expectTips(s, "p5-cage.jpg");
      expect(await s.live.evaluate((live, first) => live === first, region)).toBe(true);
      await proof(page, locale === "en" ? "k5" : "k5-ms", [width]);
    });
  }
}
