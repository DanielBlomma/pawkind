import { expect, type Page } from "@playwright/test";

import { review, text } from "./data";
import { test } from "./fixture";
import { expectGap } from "./gaps";
import { expectReceiptWithOptionalAccount } from "./receipt";

// B-154 T2: the K4 checks of the receipt must fail on a card ask, and on a receipt that the API did not record.
const check = (page: Page) => expectReceiptWithOptionalAccount(page, "en", "25");
const editable = (name: string) => ({ html: `<div role="textbox" contenteditable="true" aria-label="${name}"></div>`, error: /contenteditable|textbox/ });
const cases = [
  { name: "a Card number field on the receipt (control)", html: '<input aria-label="Card number">', error: /input, select, textarea/ },
  { name: "a CVV field on the receipt", ...editable("CVV") },
  { name: "a security code field on the receipt", ...editable("Security code") },
];

for (const item of cases) {
  test(`K4 fails on ${item.name}`, async ({ page }) => {
    await page.goto(review("en", "?amount=25"));
    await page.getByRole("button", { name: text.en.confirm }).click();
    await expectGap(page, check, item.html, item.error);
  });
}

test("K4 fails on a receipt that the API did not record", async ({ page }) => {
  const reference = "00000000-0000-4000-8000-000000000000";
  const receipt = { reference, campaignId: "milo-vaccines", amount: 25, date: "2026-12-23" };
  await page.addInitScript((stored) => sessionStorage.setItem("pawkind-receipts", JSON.stringify({ [stored.reference]: stored })), receipt);
  await page.goto(`/en/campaigns/milo-vaccines/donate/receipt?ref=${reference}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.en.receipt);
  // The record count fails, with no record: not a different check.
  await expect(check(page)).rejects.toThrow(/toHaveLength[\s\S]*Received array:[^\n]*\[\]/);
});
