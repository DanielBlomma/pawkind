import type { Page } from "@playwright/test";

import { receiptRef } from "../steps";
import { texts, type Locale } from "./texts";

/** On the campaign page of Milo, with the mouse: type the amount, check it, and confirm. Gives the reference. */
export async function donateWithMouse(page: Page, locale: Locale, amount: string) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.donate }).click();
  await page.getByText(t.other, { exact: true }).click();
  await page.getByRole("textbox", { name: t.field }).fill(amount);
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByRole("button", { name: t.confirm }).click();
  return receiptRef(page);
}
