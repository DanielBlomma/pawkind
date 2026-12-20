import { expect, test } from "@playwright/test";

import { expectNoAccountOrCardField, rm } from "./steps";

test("a donor selects a preset amount, checks it, and changes it without loss of data", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines");
  await page.getByRole("link", { name: "Donate to Milo" }).click();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate");
  await expect(page).toHaveTitle("Donate to Milo – PawKind demo");
  await expect(page.getByRole("status")).toContainText("Simulated payment – no real money moves");
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expectNoAccountOrCardField(page);

  await page.getByRole("radio", { name: rm("50") }).check();
  await page.getByRole("button", { name: "Continue to check" }).click();

  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=50");
  await expect(page).toHaveTitle("Check your donation – PawKind demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your donation");
  await expect(page.getByRole("status")).toContainText("Simulated payment – no real money moves");
  await expect(page.locator(".donate-summary")).toContainText(rm("50"));
  await expect(page.locator(".donate-summary")).toContainText("Vaccines for Milo");
  await expect(page.locator(".donate-summary")).toContainText("Paws Haven KL");
  await expectNoAccountOrCardField(page);

  await page.getByRole("link", { name: "Change the amount" }).click();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate?amount=50");
  await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();

  await page.getByRole("radio", { name: rm("100") }).check();
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page.locator(".donate-summary")).toContainText(rm("100"));
});
