import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { holdAnswer, reviewKey } from "../steps";
import { referenceOf, storedReceipts } from "./helpers";

const review = "/en/campaigns/milo-vaccines/donate/review?amount=20";
const confirm = "I have paid (simulated)";

test("a double click on Confirm makes one receipt and one record", async ({ page }) => {
  await page.goto(review);
  const { release, requests } = await holdAnswer(page);
  await page.getByRole("button", { name: confirm }).dblclick();
  const key = await reviewKey(page);
  release();
  const reference = await referenceOf(page);
  await expect(page.locator(".donate-summary")).toContainText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);
  expect(requests).toHaveLength(1);
  expect(recordsOfKey(key)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 20, method: "duitnow_qr" }]);
});

test("Enter two times on Confirm makes one receipt and one record", async ({ page }) => {
  await page.goto(review);
  const { release, requests } = await holdAnswer(page);
  await page.getByRole("button", { name: confirm }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const key = await reviewKey(page);
  release();
  const reference = await referenceOf(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your donation");
  expect(await storedReceipts(page)).toHaveLength(1);
  expect(requests).toHaveLength(1);
  expect(recordsOfKey(key).map((record) => record.reference)).toEqual([reference]);
});
