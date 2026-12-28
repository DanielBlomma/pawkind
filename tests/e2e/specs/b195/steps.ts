import { expect, type Page } from "@playwright/test";

import { formatMoney } from "../../../../apps/web/lib/money";
import { row } from "../b16/row";
import { texts, type Loc } from "../b19/login";

export const milo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };
/** The amount of each test, in RM. */
export const amount = 500;
const main = (page: Page) => page.getByRole("main");

/** The review or the confirmation shows each campaign with its shelter and half of the amount, the total, and no id. */
export async function expectParts(page: Page, locale: Loc, title: string, names: string[], id: string) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  for (const name of names) await expect(row(page, name)).toHaveText(formatMoney(amount / names.length, locale));
  await expect(row(page, texts[locale].Sponsors.total)).toHaveText(formatMoney(amount, locale));
  await expect(main(page)).not.toContainText(id);
}

/** Confirm on the review page, with this key in the URL. The app uses the key of the URL when it has one. */
export async function confirm(page: Page, locale: Loc, key: string) {
  await page.evaluate((value) => history.replaceState(null, "", `${location.search}&key=${value}`), key);
  await main(page).getByRole("button", { name: texts[locale].Sponsors.confirm }).click();
}
