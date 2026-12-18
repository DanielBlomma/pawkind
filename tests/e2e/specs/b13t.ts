import { expect, type Page } from "@playwright/test";

import { pdf, photo, stepText, texts, type Loc } from "./b12t";

/** The facts of step 2. An empty age is not typed. */
export type Facts = { name: string; species: "cat" | "dog" | "other"; age: string; care: string; target: string };
export const luna: Facts = { name: "Luna", species: "cat", age: "3 years", care: "Eye surgery", target: "1,500" };
export const parts = ["title", "story", "need"] as const;

/** Makes a campaign with the facts in the app, saves the Draft and opens "Edit draft". */
export async function openDraft(page: Page, locale: Loc, facts: Facts = luna) {
  const [t, main] = [texts[locale].NewCampaign, page.getByRole("main")];
  await page.goto(`/${locale}/shelters/new`);
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await expect(main.locator("h1")).toContainText(stepText(locale, 2));
  await main.getByLabel(t.animalNameLabel).fill(facts.name);
  await main.getByLabel(t.species[facts.species]).check();
  if (facts.age) await main.getByLabel(t.ageLabel).fill(facts.age);
  await main.getByLabel(t.careNeedLabel).fill(facts.care);
  await main.getByLabel(t.targetLabel).fill(facts.target);
  await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByRole("button", { name: t.save }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  await main.getByRole("link", { name: texts[locale].DraftEditor.editLink }).click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(texts[locale].DraftEditor.editTitle);
}

/** The textarea of a part. */
export const field = (page: Page, locale: Loc, part: (typeof parts)[number]) =>
  page.getByRole("main").getByLabel(texts[locale].DraftEditor.parts[part], { exact: true });

