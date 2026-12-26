import { expect, type Page } from "@playwright/test";

import { formatMoney } from "../../../../apps/web/lib/money";
import { row } from "../b16/row";
import { texts, type Loc } from "../b19/login";

export const milo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };
const main = (page: Page) => page.getByRole("main");

/** The review or the confirmation shows each campaign with its shelter and half of the amount, the total, and no id. */
export async function expectParts(page: Page, locale: Loc, title: string, names: string[], amount: number, id: string) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  for (const name of names) await expect(row(page, name)).toHaveText(formatMoney(amount / names.length, locale));
  await expect(row(page, texts[locale].Sponsors.total)).toHaveText(formatMoney(amount, locale));
  await expect(main(page)).not.toContainText(id);
}
