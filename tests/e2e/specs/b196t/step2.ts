import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b12t";
import { editor } from "../b180/editor";
import { facts } from "./words";

/** Back opens step 2 with each fact. Continue needs no new file, and opens step 3 again. */
export async function expectFactsInStep2(page: Page, locale: Loc) {
  const { t, main, button } = editor(page, locale);
  const { back, animalNameLabel, species, ageLabel, careNeedLabel, targetLabel } = t.NewCampaign;
  await button(back).click();
  await expect(main.getByLabel(animalNameLabel)).toHaveValue(facts.name);
  await expect(main.getByLabel(species.cat)).toBeChecked();
  await expect(main.getByLabel(ageLabel)).toHaveValue(facts.age);
  await expect(main.getByLabel(careNeedLabel)).toHaveValue(facts.care);
  await expect(main.getByLabel(targetLabel)).toHaveValue("41735.5");
  await button(t.NewCampaign.continue).click();
}
