import { expect } from "@playwright/test";

import { setWidth, widths } from "../axeStates/scan";
import { locales } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { editor } from "../b180/editor";
import { expectSaved } from "../b180/saved";
import { test } from "../consoleErrors";
import { readDemo } from "../demoStore";
import { cards, openDashboard } from "./dashboard";
import { toText } from "./flow";
import { shown } from "./screen";
import { facts, parts, typed } from "./words";

/** K3, as before B-196: with free storage, the campaign is saved, and a reload shows the draft with its text. */
for (const width of widths) {
  for (const locale of locales) {
    test(`${width} px ${locale}: K3 a demo campaign that saves correctly is one Draft after a reload`, async ({ page }) => {
      await setWidth(page, width);
      const { field, preview } = editor(page, locale);
      await page.goto(`/${locale}/shelters/new`);
      await toText(page, locale);
      for (const part of parts) await field(part).fill(typed[locale][part]);
      await expectSaved(page, locale);
      const before = await shown(page, locale);
      expect(before.text).toEqual(Object.values(typed[locale]));

      await page.reload();
      await expect(field("story")).toHaveValue(typed[locale].story);
      await expect(preview.getByText(typed[locale].story, { exact: true })).toBeVisible();
      expect(await shown(page, locale)).toEqual(before);
      const pictures = await shots({ page }, field("story"));
      await setWidth(page, width);
      expect((await readDemo(page)).campaigns).toMatchObject([
        { animalName: facts.name, species: "cat", age: facts.age, careNeed: facts.care, target: 41735.5, status: "draft", parts: typed[locale] },
      ]);

      await openDashboard(page, locale);
      await expect(cards(page)).toHaveCount(1);
      writeShots(locale === "en" ? "k3" : "k3-ms", pictures, width);
    });
  }
}
