import { expect, type Page } from "@playwright/test";

import { expectNoCard } from "./account";
import { type Locale, rm, text } from "./data";

/**
 * K4 on the receipt: the donation is complete without an account. The only fields are the empty, optional email and
 * password of the donor account (#3113), and the page has no card field. The test never fills the account form.
 */
export async function expectReceiptWithOptionalAccount(page: Page, locale: Locale, amount: string) {
  const t = text[locale];
  const main = page.getByRole("main");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.receipt);
  // The value of the exact Amount row of the summary.
  await expect(main.locator(`dt:text-is("${t.terms[0]}") + dd`)).toHaveText(rm(amount));

  const account = main.getByRole("region", { name: t.account.title });
  const fields = main.locator("input, select, textarea");
  await expect(fields).toHaveCount(2);
  await expect(account.locator("input, select, textarea")).toHaveCount(2);
  for (const name of t.account.fields) {
    await expect(account.getByLabel(name, { exact: true })).toHaveValue("");
  }
  await expect(account.getByRole("button", { name: t.account.submit })).toBeVisible();
  // Optional: no field is required.
  await expect(page.locator(":required, [aria-required='true']")).toHaveCount(0);
  await expectNoCard(page);
}
