import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { chooseAmount } from "./amount";
import { confirmButton, receiptReference, rm, row, storedReceipts, text } from "./helpers";

test("two donations to two campaigns give two receipts, and each receipt shows its own campaign and amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await chooseAmount(page, "en", "20");
  await confirmButton(page, "en").click();
  const milo = await receiptReference(page, "en");

  await page.goto("/en/campaigns/bella-leg-surgery/donate");
  await chooseAmount(page, "en", "35.50");
  await confirmButton(page, "en").click();
  const bella = await receiptReference(page, "en", "bella-leg-surgery");
  expect(bella).not.toBe(milo);
  await expect(row(page, "Amount")).toHaveText(rm("35.50"));
  await expect(row(page, "Campaign")).toHaveText(text.en.bella);

  expect(await storedReceipts(page)).toEqual([
    expect.objectContaining({ reference: milo, campaignId: "milo-vaccines", amount: 20 }),
    expect.objectContaining({ reference: bella, campaignId: "bella-leg-surgery", amount: 35.5 }),
  ]);

  await page.goto(`/en/campaigns/milo-vaccines/donate/receipt?ref=${milo}`);
  await expect(row(page, "Receipt reference")).toHaveText(milo);
  await expect(row(page, "Amount")).toHaveText(rm("20"));
  await expect(row(page, "Campaign")).toHaveText(text.en.milo);

  // The reference of Milo with the campaign of Bella is not a receipt.
  await page.goto(`/en/campaigns/bella-leg-surgery/donate/receipt?ref=${milo}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.en.notFound);
  await expect(page.locator(".donate-summary")).toHaveCount(0);
  expect(await storedReceipts(page)).toHaveLength(2);
});
