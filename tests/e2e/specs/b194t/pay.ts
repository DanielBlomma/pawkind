import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { row } from "../donate/journey/steps";
import { receiptRef } from "../donate/steps";
import { heading, main, type Shown } from "./steps";

/** Types the amount in "Another amount" and pushes Continue. */
export async function typeAmount(page: Page, locale: Loc, amount: string) {
  const t = texts[locale].Donate;
  await main(page).getByRole("radio", { name: t.otherOption }).check();
  await main(page).getByLabel(t.otherLabel).fill(amount);
  await main(page).getByRole("button", { name: t.continue }).click();
}

/** The rows of the review or the receipt: the amount, the title of the campaign and the shelter, that a user sees. */
export async function expectRows(page: Page, locale: Loc, amount: string, { title, shelter }: Shown) {
  const t = texts[locale].Donate;
  for (const [term, value] of [[t.reviewAmount, `RM ${amount}`], [t.reviewCampaign, title], [t.reviewShelter, shelter]]) {
    // The Amount row of the review also has the "Change the amount" link in a second definition.
    await expect(row(page, term).first()).toHaveText(value);
    await expectSeen(row(page, term).first());
  }
}

/** The donor pushes "I have paid (simulated)" on the review. The receipt opens. It gives the reference. */
export async function pay(page: Page, locale: Loc, id: string) {
  const name = { en: "I have paid (simulated)", ms: "Saya sudah bayar (simulasi)" }[locale];
  await main(page).getByRole("button", { name, exact: true }).click();
  const reference = await receiptRef(page, id);
  await expect(heading(page)).toHaveText({ en: "Thank you for your donation", ms: "Terima kasih atas derma anda" }[locale]);
  return reference;
}
