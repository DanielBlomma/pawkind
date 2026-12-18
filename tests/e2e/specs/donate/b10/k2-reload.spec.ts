import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { holdAnswer, reviewKey } from "../steps";
import { confirmButton, receiptReference, row, storedReceipts } from "./helpers";

test("a reload of the review page after Confirm, then Confirm again, gives the same receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  // The API records the donation, but the answer does not come back, as on a slow network.
  const { requests } = await holdAnswer(page);
  await confirmButton(page, "en").click();
  const key = await reviewKey(page);
  await expect.poll(() => requests.length).toBe(1);
  await expect.poll(() => recordsOfKey(key).length).toBe(1);
  const [record] = recordsOfKey(key);
  expect(await storedReceipts(page)).toHaveLength(0);

  // Reload first: an unroute lets the held answer come.
  await page.reload();
  await page.unrouteAll({ behavior: "ignoreErrors" });
  expect(await reviewKey(page)).toBe(key);
  await confirmButton(page, "en").click();
  expect(await receiptReference(page, "en")).toBe(record.reference);
  await expect(row(page, "Receipt reference")).toHaveText(record.reference);
  expect(await storedReceipts(page)).toHaveLength(1);
  expect(recordsOfKey(key)).toEqual([record]);
});
