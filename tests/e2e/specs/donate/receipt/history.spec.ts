import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { referenceOf, rm, storedReceipts } from "./helpers";

test("a reload of the receipt, Back and Forward make no second receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate");
  await page.getByRole("radio", { name: rm("20") }).check();
  await page.getByRole("button", { name: "Continue to check" }).click();
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  const reference = await referenceOf(page);

  await page.reload();
  await expect(page.locator(".donate-summary")).toContainText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);

  // The receipt replaced the review page in the history, so Back goes to the amount step, not to Confirm.
  await page.goBack();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate?amount=20");
  await expect(page.getByRole("radio", { name: rm("20") })).toBeChecked();

  await page.goForward();
  await expect(page.locator(".donate-summary")).toContainText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);
});
