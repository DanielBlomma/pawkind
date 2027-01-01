import { expect } from "@playwright/test";

import { setWidth, widths } from "../axeStates/scan";
import { locales } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { saveStatus } from "../b180/saved";
import { test } from "../consoleErrors";
import { expectNotSaved, failFirstSave } from "./flow";
import { expectStep3, shown } from "./screen";
import { expectNoSpace } from "./storage";
import { typed } from "./words";

/** K2: the storage is still full after the reload. The page shows that the text is not saved, also after a second reload. */
for (const width of widths) {
  for (const locale of locales) {
    test(`${width} px ${locale}: K2 each reload with a full storage shows that the text is not saved`, async ({ page }) => {
      await setWidth(page, width);
      await failFirstSave(page, locale);
      const before = await shown(page, locale);

      await page.reload();
      await expectNotSaved(page, locale);
      await expectNoSpace(page);
      const pictures = await shots({ page }, saveStatus(page));
      await setWidth(page, width);

      await page.reload();
      await expectNotSaved(page, locale);
      await expectStep3(page, locale, typed[locale].story);
      expect(await shown(page, locale)).toEqual(before);
      writeShots(locale === "en" ? "k2" : "k2-ms", pictures, width);
    });
  }
}
