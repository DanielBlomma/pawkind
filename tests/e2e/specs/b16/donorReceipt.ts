import { expect, type Page } from "@playwright/test";

import { messages, type Locale } from "../campaignText";
import { receiptRef } from "../donate/steps";
import { journeyText } from "./journeyText";
import { row } from "./row";

/** TS-1, the end: the simulated receipt of the RM 20 donation to Rimau, kept in the tab. */
export async function donorReceipt(page: Page, locale: Locale) {
  const { Donate } = messages(locale);
  // Since B-21 the reference is the uuid of the API record, also the storage key.
  const ref = await receiptRef(page, "rimau-eye-treatment");
  await expect(row(page, Donate.reviewAmount)).toHaveText("RM 20");
  await expect(row(page, Donate.reviewCampaign)).toHaveText(journeyText[locale].rimau);
  await expect(row(page, Donate.receiptPayment)).toHaveText(Donate.simulatedLabel);
  const receipts = await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")));
  expect(receipts).toEqual([ref]);
}
