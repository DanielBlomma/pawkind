import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { chooseAmount } from "./amount";
import { sentKey } from "./api";
import { confirmButton, receiptReference, row, storedReceipts, text } from "./helpers";

test("Back, then Continue and Confirm again, is a new confirmation with a new receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await chooseAmount(page, "en", "20");
  const firstKey = await sentKey(page, () => confirmButton(page, "en").click());
  const first = await receiptReference(page, "en");

  await page.goBack();
  await page.getByRole("button", { name: text.en.continue }).click();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=20");
  const secondKey = await sentKey(page, () => confirmButton(page, "en").click());
  const second = await receiptReference(page, "en");
  expect(second).not.toBe(first);
  expect(secondKey).not.toBe(firstKey);
  await expect(row(page, "Receipt reference")).toHaveText(second);
  expect((await storedReceipts(page)).map((receipt) => receipt.reference)).toEqual([first, second]);
  expect([recordsOfKey(firstKey), recordsOfKey(secondKey)]).toEqual([
    [expect.objectContaining({ reference: first })],
    [expect.objectContaining({ reference: second })],
  ]);
});
