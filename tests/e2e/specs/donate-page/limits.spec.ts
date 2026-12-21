import { expect, test } from "@playwright/test";

import { rm } from "./steps";

for (const amount of ["5", "10000"]) {
  test(`the limit RM ${amount} is valid and the review page shows it`, async ({ page }) => {
    await page.goto("/en/campaigns/milo-vaccines/donate");
    await page.getByRole("radio", { name: "Another amount" }).check();
    await page.getByRole("textbox", { name: "Amount in RM" }).fill(amount);
    await page.getByRole("button", { name: "Continue to check" }).click();
    await expect(page).toHaveURL(`/en/campaigns/milo-vaccines/donate/review?amount=${amount}`);
    await expect(page.locator(".donate-summary")).toContainText(rm(amount === "5" ? "5" : "10,000"));
  });
}

for (const query of ["", "?amount=abc", "?amount=4.99", "?amount=10000.01"]) {
  test(`the review page without a valid amount (${query || "no amount"}) opens the amount step`, async ({ page }) => {
    await page.goto(`/en/campaigns/milo-vaccines/donate/review${query}`);
    await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  });
}

test("/en/campaigns/no-such-campaign/donate/review?amount=20 gives 404", async ({ page }) => {
  const response = await page.goto("/en/campaigns/no-such-campaign/donate/review?amount=20");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Campaign not found");
});
