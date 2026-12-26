import type { Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { receiptRef } from "../donate/steps";

/** From the review: the button "I have paid (simulated)", then the receipt. It gives the reference. */
export async function pay(page: Page, locale: Loc, id: string) {
  await page.getByRole("main").getByRole("button", { name: texts[locale].Donate.paid }).click();
  return receiptRef(page, id);
}
