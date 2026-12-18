import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { holdAnswer, reviewKey } from "../steps";
import { confirmButton, receiptReference, storedReceipts, text } from "./helpers";

test("a click and two more Enter presses on Confirm during a slow answer make one receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  const { release, requests } = await holdAnswer(page);
  await confirmButton(page, "en").click();
  const key = await reviewKey(page);
  const pending = page.getByRole("button", { name: text.en.confirming });
  await expect(pending).toBeVisible();
  // Playwright does not click an aria-disabled button, so the donor presses Enter on it two more times.
  await expect(pending).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(pending).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(await storedReceipts(page)).toHaveLength(0);

  release();
  const reference = await receiptReference(page, "en");
  expect(requests).toHaveLength(1);
  expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference })]);
  expect(recordsOfKey(key)).toEqual([expect.objectContaining({ reference })]);
});
