import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { saveStatus } from "../b180/saved";
import { test } from "../consoleErrors";
import { cards, openDashboard } from "./dashboard";
import { expectNotSaved, failFirstSave } from "./flow";
import { expectStep3 } from "./screen";
import { freeStorage } from "./storage";
import { addressId, expectOneDraft } from "./tab";
import { typed } from "./words";

for (const locale of locales) {
  const { story } = typed[locale];

  test(`${locale}: a reload just after the last key shows the newest story`, async ({ page }) => {
    const { t, field } = await failFirstSave(page, locale);
    await page.reload();
    await expectNotSaved(page, locale);
    await field("story").press("Control+End");
    await field("story").pressSequentially(" XYZ");
    await expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.saving);
    await page.reload();
    await expectStep3(page, locale, `${story} XYZ`);
    await expectNotSaved(page, locale);
  });

  test(`${locale}: free storage and a change after the reload make one Draft, and the error goes away`, async ({ page }) => {
    const { field } = await failFirstSave(page, locale);
    const id = addressId(page);
    await page.reload();
    await expectNotSaved(page, locale);
    await freeStorage(page, "localStorage");
    await field("story").fill(`${story} 2`);
    await expectOneDraft(page, locale, `${story} 2`, id);
    await page.reload();
    await expect(field("story")).toHaveValue(`${story} 2`);
    await openDashboard(page, locale);
    await expect(cards(page)).toHaveCount(1);
  });

  test(`${locale}: free storage and a reload with no change make one Draft`, async ({ page }) => {
    await failFirstSave(page, locale);
    const id = addressId(page);
    await freeStorage(page, "localStorage");
    await page.reload();
    await expectStep3(page, locale, story);
    await expectOneDraft(page, locale, story, id);
  });
}
