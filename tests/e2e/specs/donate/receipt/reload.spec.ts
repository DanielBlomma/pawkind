import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { holdAnswer, reviewKey } from "../steps";
import { referenceOf, rm, storedReceipts } from "./helpers";

const confirm = "Confirm simulated donation";

test("a reload of the review page before the answer, then Confirm again, makes no second record", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  // The API records the donation, but the answer never comes, as on a slow network.
  await holdAnswer(page);
  await page.getByRole("button", { name: confirm }).click();
  const key = await reviewKey(page);
  await expect.poll(() => recordsOfKey(key).length).toBe(1);
  expect(await storedReceipts(page)).toHaveLength(0);

  // Reload first: an unroute lets the held answer come.
  await page.reload();
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.getByRole("button", { name: confirm }).click();
  const reference = await referenceOf(page);
  await expect(page.locator(".donate-summary")).toContainText(reference);
  expect(recordsOfKey(key).map((record) => record.reference)).toEqual([reference]);
  expect(await storedReceipts(page)).toHaveLength(1);
});

test("a new donation from the amount step gets a new key and a new reference", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: confirm }).click();
  const first = await referenceOf(page);
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await page.getByRole("radio", { name: rm("20") }).check();
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: confirm }).click();
  expect(await referenceOf(page)).not.toBe(first);
  expect(await storedReceipts(page)).toHaveLength(2);
});
