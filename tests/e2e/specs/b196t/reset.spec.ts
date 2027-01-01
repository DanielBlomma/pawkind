import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { locales } from "../b12t";
import { test } from "../consoleErrors";
import { cards, openDashboard } from "./dashboard";
import { failFirstSave } from "./flow";
import { expectStep3 } from "./screen";
import { tabData, unsavedKey } from "./tab";
import { facts, typed } from "./words";

for (const locale of locales) {
  test(`${locale}: Reset demo in the same tab removes the unsaved campaign`, async ({ page }) => {
    const { t, main, button } = await failFirstSave(page, locale);
    const address = page.url();
    await openDashboard(page, locale);
    await page.goto(address);
    await expectStep3(page, locale, typed[locale].story);
    expect(await tabData(page)).toHaveProperty(unsavedKey);

    await openDashboard(page, locale);
    await button(t.Shelter.reset).click();
    await expectSeen(main.getByText(t.Shelter.resetDone));
    expect(await tabData(page)).toEqual({});
    await page.goto(address);
    await expectSeen(main.getByRole("heading", { name: t.DraftEditor.notFoundTitle }));
    await expect(main).not.toContainText(facts.name);
    await page.goto(`/${locale}/shelters/demo`);
    await expect(button(t.Shelter.reset)).toBeEnabled();
    await expect(cards(page)).toHaveCount(0);
  });
}
