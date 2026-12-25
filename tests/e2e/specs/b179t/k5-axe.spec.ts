import { expect } from "@playwright/test";

import { expectNoSeriousIssueInEachTheme, setWidth, widths } from "../axeStates/scan";
import { expectSeen, tablePhoto } from "../b122t/see";
import { locales, pdf } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { expectBusy } from "../b179/step1";
import { test } from "../consoleErrors";
import { applyTheme } from "../themes";
import { expectPhotoAndTips, openForm } from "./parts";
import { endRead, holdReads } from "./reads";

// K5: axe finds no critical or serious issue while the photo loads, with the tips, and with the failure note.
for (const width of widths) {
  for (const locale of locales) {
    test(`${width} px ${locale}: K5 step 1 has no serious axe issue in each theme`, async ({ page }) => {
      await setWidth(page, width);
      await holdReads(page);
      const parts = await openForm(page, locale);
      const { f, s } = parts;
      await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
      await expectBusy(s);
      await expectNoSeriousIssueInEachTheme(page);
      await endRead(page, 0);
      await expectPhotoAndTips(parts, "p5-cage.jpg");
      await expectNoSeriousIssueInEachTheme(page);
      await applyTheme(page, "high-contrast");
      const pictures = await shots(s, s.tips);
      await setWidth(page, width);
      await s.input.setInputFiles(pdf);
      await s.next.click();
      await expectSeen(s.main.getByRole("alert").first());
      await expect(s.input).toHaveAccessibleDescription(new RegExp(f.t.errors.photoType));
      await expectNoSeriousIssueInEachTheme(page);
      writeShots(locale === "en" ? "k5" : "k5-ms", pictures, width);
    });
  }
}
