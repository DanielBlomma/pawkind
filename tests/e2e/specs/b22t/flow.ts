import { expect, type Page } from "@playwright/test";

import { pdf, photo } from "../b12t";
import { logIn, texts, type Loc } from "../b19/login";
import { approvedShelter } from "../b22/steps";

/** A new approved shelter. The member logs out, then logs in again with the login form. */
export async function loggedInMember(page: Page, locale: Loc = "en") {
  const shelter = await approvedShelter(page, locale);
  await page.getByRole("main").getByRole("button", { name: texts[locale].Shelter.logOut }).click();
  await logIn(page, shelter, locale);
  return shelter;
}

export const facts = { name: "Kiki", age: "2 years", care: "Leg operation", target: "1,200" };

/** From the own dashboard: New campaign, the photo, Continue, and these facts in step 2. */
export async function typeFacts(page: Page, locale: Loc, typed: typeof facts) {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.title }).click();
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByLabel(t.animalNameLabel).fill(typed.name);
  await main.getByLabel(t.species.cat).check();
  await main.getByLabel(t.ageLabel).fill(typed.age);
  await main.getByLabel(t.careNeedLabel).fill(typed.care);
  await main.getByLabel(t.targetLabel).fill(typed.target);
  await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);
}

/** The 3 steps with these facts, check (on step 3), then Save as draft. */
export async function makeCampaign(page: Page, locale: Loc = "en", typed = facts, check = async () => {}) {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  await typeFacts(page, locale, typed);
  await main.getByRole("button", { name: t.continue }).click();
  await check();
  await main.getByRole("button", { name: t.save }).click();
}
