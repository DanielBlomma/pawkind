import type { Page } from "@playwright/test";

import { texts, type Loc } from "../../b19/login";
import { receiptRef } from "../../donate/steps";

/** A donor gives RM 20 in another tab, on the screen: the review page, "I have paid (simulated)", then the receipt. */
export async function donate(page: Page, id: string, locale: Loc) {
  const donor = await page.context().newPage();
  await donor.goto(`/${locale}/campaigns/${id}/donate/review?amount=20`);
  await donor.getByRole("button", { name: texts[locale].Donate.paid }).click();
  await receiptRef(donor, id);
  await donor.close();
}
