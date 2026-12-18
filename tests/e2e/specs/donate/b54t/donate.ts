import { expect, type Page } from "@playwright/test";

import { receiptRef } from "../steps";
import type { ApiCampaign } from "./api";
import { texts, type Locale } from "./texts";

/** One simulated donation with the mouse, from the campaign page to the receipt. */
export async function donate(page: Page, locale: Locale, c: ApiCampaign, amount: string) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await page.goto(`/${locale}/campaigns/${c.id}`);
  await main.getByRole("link", { name: `${t.donateTo}${c.animal.name}` }).click();
  await page.getByText(t.other, { exact: true }).click();
  await page.getByRole("textbox", { name: t.field }).fill(amount);
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByRole("button", { name: t.confirm }).click();
  await receiptRef(page, c.id);
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.receipt);
}
