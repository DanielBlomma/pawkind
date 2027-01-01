import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { tablePhoto } from "../b122t/see";
import { locales, stepText } from "../b12t";
import { test } from "../consoleErrors";
import { openDashboard } from "./dashboard";
import { failFirstSave } from "./flow";
import { facts } from "./words";

for (const locale of locales) {
  test(`${locale}: the link for a new campaign opens an empty form after the failed save`, async ({ page }) => {
    const { t, main, button } = await failFirstSave(page, locale);
    await openDashboard(page, locale);
    await main.getByRole("link", { name: t.NewCampaign.title }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/new`);
    await expect(main.getByRole("heading", { level: 1 })).toContainText(stepText(locale, 1));
    await expect(main.getByRole("img")).toHaveCount(0);
    await button(t.NewCampaign.continue).click();
    await expectSeen(main.getByText(t.NewCampaign.errors.photoRequired).first());

    // Step 2 is empty too.
    await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(tablePhoto("p4-blur.jpg"));
    await expect(main.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeVisible();
    await button(t.NewCampaign.continue).click();
    const { animalNameLabel, ageLabel, careNeedLabel, targetLabel } = t.NewCampaign;
    for (const label of [animalNameLabel, ageLabel, careNeedLabel, targetLabel]) await expect(main.getByLabel(label)).toHaveValue("");
    await expect(main).not.toContainText(facts.name);
  });
}
