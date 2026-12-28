import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";

export const main = (page: Page) => page.getByRole("main");
export const box = (page: Page, name: string) => main(page).getByRole("checkbox", { name, exact: true });
export const amountField = (page: Page, locale: Loc) => main(page).getByLabel(texts[locale].Sponsors.amountLabel, { exact: true });

/** The line with the number of the selected campaigns. */
const countText = (locale: Loc, count: number) =>
  ({ en: count === 0 ? "No campaign selected" : `${count} campaign${count > 1 ? "s" : ""} selected`, ms: count === 0 ? "Tiada kempen dipilih" : `${count} kempen dipilih` })[locale];

/** Only these campaigns are selected. */
export async function expectSelected(page: Page, locale: Loc, names: string[]) {
  await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors($|\\?)`));
  for (const name of names) await expect(box(page, name)).toBeChecked();
  await expect(main(page).getByRole("checkbox", { checked: true })).toHaveCount(names.length);
  await expectSeen(main(page).getByText(countText(locale, names.length), { exact: true }));
}

/** Pushes the checkbox of each campaign. It is not checked before, and it stays checked. */
async function select(page: Page, locale: Loc, names: string[]) {
  await expectSelected(page, locale, []);
  for (const [index, name] of names.entries()) {
    await expectSeen(box(page, name));
    await expect(box(page, name)).not.toBeChecked();
    await box(page, name).click();
    await expectSelected(page, locale, names.slice(0, index + 1));
  }
}

/** Opens the discovery page, selects the campaigns and types the amount. */
export async function choose(page: Page, locale: Loc, names: string[], amount: string) {
  await page.goto(`/${locale}/sponsors`);
  await select(page, locale, names);
  await amountField(page, locale).fill(amount);
}
