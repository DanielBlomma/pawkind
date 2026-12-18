import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { chooseAmount } from "./amount";
import { confirm20, confirmButton, receiptReference, rm, row, storedReceipts } from "./helpers";

test("a reload of the receipt shows the same receipt and makes no second one", async ({ page }) => {
  const reference = await confirm20(page, "en");
  await page.reload();
  await expect(row(page, "Receipt reference")).toHaveText(reference);
  expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference })]);
});

test("Back after the confirmation goes to the amount step, and Forward shows the same receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await chooseAmount(page, "en", "20");
  await confirmButton(page, "en").click();
  const reference = await receiptReference(page, "en");

  await page.goBack();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate?amount=20");
  await expect(page.getByRole("radio", { name: rm("20"), exact: true })).toBeChecked();
  await expect(confirmButton(page, "en")).toHaveCount(0);
  expect(await storedReceipts(page)).toHaveLength(1);

  await page.goForward();
  expect(await receiptReference(page, "en")).toBe(reference);
  await expect(row(page, "Receipt reference")).toHaveText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);
});
