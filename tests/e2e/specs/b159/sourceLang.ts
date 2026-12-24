import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { texts, type Loc } from "../b19/login";

/** Age and care need in the language of the saved draft. */
export const savedFacts = {
  en: { age: "2 years", careNeed: "Leg surgery" },
  ms: { age: "2 tahun", careNeed: "Pembedahan kaki" },
};

/** From the own dashboard: New campaign with the age and care need of the locale, and Save as draft. Gives the id. */
export async function saveDraftIn(page: Page, locale: Loc) {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.title }).click();
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await fillFacts(page, locale);
  await main.getByLabel(t.ageLabel).fill(savedFacts[locale].age);
  await main.getByLabel(t.careNeedLabel).fill(savedFacts[locale].careNeed);
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByRole("button", { name: t.save }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/shelters/drafts/[^/?]+\\?dashboard=own$`));
  return new URL(page.url()).pathname.split("/").at(-1) as string;
}
