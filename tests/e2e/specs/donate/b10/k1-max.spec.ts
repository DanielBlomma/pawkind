import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { chooseAmount, proof } from "./amount";
import { sentKey } from "./api";
import { confirm20, confirmButton, receiptReference, rm, row, storedReceipts, widths } from "./helpers";

test("the largest amount shows as RM 10,000 on the receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await chooseAmount(page, "en", "10,000");
  const key = await sentKey(page, () => confirmButton(page, "en").click());
  const reference = await receiptReference(page, "en");
  await expect(row(page, "Amount")).toHaveText(rm("10,000"));
  expect(await storedReceipts(page)).toEqual([expect.objectContaining({ amount: 10000 })]);
  expect(recordsOfKey(key)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 10000, method: "duitnow_qr" }]);
});

for (const width of widths) {
  test(`k1 proof at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await confirm20(page, "en");
    await expect(page.locator(".donate-summary")).toBeVisible();
    await proof(page, `k1-${width}`, page.locator(".donate-summary"));
  });
}
