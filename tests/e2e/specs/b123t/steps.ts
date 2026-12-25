import { expect, type Locator, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { texts, type Loc } from "../b19/login";
import { tabTo } from "../b19t/steps";
import { leaveSaved } from "../b180/saved";

/** For shelters, then the link "Try the demo shelter". */
export async function openDemo(page: Page, locale: Loc) {
  await page.goto(`/${locale}/shelters`);
  await page.getByRole("main").getByRole("link", { name: texts[locale].ShelterStart.tryDemo }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
}

/** From the dashboard on the screen: New campaign, the 3 steps (cat Luna), and back to the dashboard with the saved draft. */
export async function saveNew(page: Page, locale: Loc) {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.title }).click();
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await fillFacts(page, locale);
  await main.getByRole("button", { name: t.continue }).click();
  await leaveSaved(page, locale);
}

/** The cards of the dashboard with this heading. */
export const cards = (page: Page, heading: string) =>
  page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3, name: heading, exact: true }) });

/** Only the keyboard: Tab until the target has the focus, then Enter. */
export async function pushWithKeys(page: Page, target: Locator) {
  await tabTo(page, target);
  await page.keyboard.press("Enter");
}

/** The new text, literal, not from the message files. */
export const later = {
  en: "You can publish it when your shelter is approved.",
  ms: "Anda boleh menerbitkannya selepas pusat perlindungan anda diluluskan.",
};
