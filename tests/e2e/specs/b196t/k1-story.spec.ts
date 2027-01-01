import { expect } from "@playwright/test";

import { setWidth, widths } from "../axeStates/scan";
import { locales } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { test } from "../consoleErrors";
import { failFirstSave } from "./flow";
import { expectStep3, shown } from "./screen";
import { expectFactsInStep2 } from "./step2";
import { facts, typed } from "./words";

/** K1: the storage of the browser is full, so the first save fails. A reload shows step 3 with the photo, the facts and the text. */
for (const width of widths) {
  for (const locale of locales) {
    test(`${width} px ${locale}: K1 a reload after a failed first save shows step 3 with the story`, async ({ page }) => {
      await setWidth(page, width);
      const { field } = await failFirstSave(page, locale);
      const before = await shown(page, locale);
      expect(before.text).toEqual(Object.values(typed[locale]));
      for (const fact of [facts.name, facts.age, facts.care]) expect(before.facts.join()).toContain(fact);

      await page.reload();
      await expectStep3(page, locale, typed[locale].story);
      expect(await shown(page, locale)).toEqual(before);
      const pictures = await shots({ page }, field("story"));
      await setWidth(page, width);

      await expectFactsInStep2(page, locale);
      await expectStep3(page, locale, typed[locale].story);
      writeShots(locale === "en" ? "k1" : "k1-ms", pictures, width);
    });
  }
}
