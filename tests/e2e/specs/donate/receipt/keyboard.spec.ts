import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { expectMiloReceipt, referenceOf, rm, storedReceipts, tabTo } from "./helpers";

test("a keyboard user goes from Discover to the receipt, and leaves without Follow or Sponsor", async ({ page }) => {
  await page.goto("/en");
  await tabTo(page, page.getByRole("link", { name: "Vaccines for Milo" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines");

  await tabTo(page, page.getByRole("link", { name: "Donate to Milo" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");

  // Tab goes into the radio group at the first amount. Space selects it, and an arrow key selects the next amount.
  await tabTo(page, page.getByRole("radio", { name: rm("20") }));
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();
  await tabTo(page, page.getByRole("button", { name: "Continue to check" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=50");

  await tabTo(page, page.getByRole("button", { name: "Confirm simulated donation" }));
  await page.keyboard.press("Enter");
  const reference = await referenceOf(page);
  await expectMiloReceipt(page, reference, "50");
  expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference, campaignId: "milo-vaccines", amount: 50 })]);

  await tabTo(page, page.getByRole("link", { name: "Back to Discover" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en");
  expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBeNull();
});
