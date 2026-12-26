import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

const main = (page: Page) => page.getByRole("main");

/** On the discovery page: selects each campaign and enters the amount. Each checkbox stays checked. */
export async function choose(page: Page, locale: Loc, names: string[], amount: string) {
  for (const name of names) {
    const box = main(page).getByRole("checkbox", { name, exact: true });
    await box.click();
    await expect(box).toBeChecked();
  }
  await main(page).getByLabel(texts[locale].Sponsors.amountLabel, { exact: true }).fill(amount);
}

/** The discovery page has only these campaigns selected, and this amount. */
export async function expectChoice(page: Page, locale: Loc, names: string[], amount: string) {
  await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors\\?campaigns=`));
  await expect(main(page).getByRole("checkbox", { checked: true })).toHaveCount(names.length);
  for (const name of names) await expect(main(page).getByRole("checkbox", { name, exact: true })).toBeChecked();
  await expect(main(page).getByLabel(texts[locale].Sponsors.amountLabel, { exact: true })).toHaveValue(amount);
}

/** Continue on the discovery page. */
export const toReview = (page: Page, locale: Loc) => main(page).getByRole("button", { name: texts[locale].Donate.continue }).click();
