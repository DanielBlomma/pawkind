import { expect, type Page } from "@playwright/test";

import { pdf, photo, stepText, texts, type Loc } from "./b12t";
import { leaveSaved } from "./b180/saved";

/** The facts of Luna that the flow types in step 2. */
export const luna = { name: "Luna", age: "3 years", care: "Eye surgery", target: "1,500" };

/** Opens New campaign, selects the photo and fills all facts of step 2, also the age. It stays on step 2. */
export async function fillSteps(page: Page, locale: Loc) {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  await page.goto(`/${locale}/shelters/new`);
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await expect(main.getByRole("heading", { level: 1 })).toContainText(stepText(locale, 2));
  await fillFacts(page, locale);
}

/** Fills all facts of step 2, also the age. The facts of Luna are the default. */
export async function fillFacts(page: Page, locale: Loc, facts = luna) {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  await main.getByLabel(t.animalNameLabel).fill(facts.name);
  await main.getByLabel(t.species.cat).check();
  await main.getByLabel(t.ageLabel).fill(facts.age);
  await main.getByLabel(t.careNeedLabel).fill(facts.care);
  await main.getByLabel(t.targetLabel).fill(facts.target);
  await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);
}

/** Goes to step 3, which saves the Draft, then to the dashboard. */
export async function saveDraft(page: Page, locale: Loc) {
  const t = texts[locale].NewCampaign;
  await page.getByRole("button", { name: t.continue }).click();
  await leaveSaved(page, locale);
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
}
