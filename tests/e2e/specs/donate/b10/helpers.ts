import { expect, type Page } from "@playwright/test";

import { receiptRef } from "../steps";
import { en } from "./text-en";
import { ms } from "./text-ms";

/** The helpers of the B-10 tests: the Confirm action, the simulated receipt, Follow and Sponsor (criteria 1 to 5). */
export type Locale = "en" | "ms";
export const text = { en, ms };
export const widths = [1280, 390] as const;

// formatMoney puts a no-break space after RM.
export const rm = (amount: string) => `RM ${amount}`;

/** The receipts in the sessionStorage of the tab. */
export async function storedReceipts(page: Page): Promise<{ reference: string; campaignId: string; amount: number }[]> {
  return page.evaluate(() => Object.values(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")));
}

/** The value of one row of the receipt summary, found by its term. */
export const row = (page: Page, term: string) =>
  page.locator(".donate-summary > div").filter({ has: page.getByRole("term").getByText(term, { exact: true }) }).getByRole("definition");

export const confirmButton = (page: Page, locale: Locale) => page.getByRole("button", { name: text[locale].confirm });

/** Waits for the receipt page of the campaign and gives the reference (the uuid of the API record) from the URL. */
export async function receiptReference(page: Page, locale: Locale, campaignId = "milo-vaccines") {
  const reference = await receiptRef(page, campaignId);
  await expect(page).toHaveURL(new RegExp(`/${locale}/campaigns/`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(text[locale].receiptTitle);
  return reference;
}

/** Opens the review page of RM 20 to Milo, pushes Confirm and gives the receipt reference. */
export async function confirm20(page: Page, locale: Locale) {
  await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
  await confirmButton(page, locale).click();
  return receiptReference(page, locale);
}
