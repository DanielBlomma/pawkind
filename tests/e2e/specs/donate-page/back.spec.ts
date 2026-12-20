import { expect, test } from "@playwright/test";

import { rm } from "./steps";

test("the browser Back button from the review page keeps another amount", async ({ page }) => {
  await page.goto("/en/campaigns/bella-leg-surgery/donate");
  await page.getByRole("radio", { name: "Another amount" }).check();
  await page.getByRole("textbox", { name: "Amount in RM" }).fill("25.50");
  await page.getByRole("button", { name: "Continue to check" }).click();
  await expect(page).toHaveURL("/en/campaigns/bella-leg-surgery/donate/review?amount=25.5");
  await expect(page.locator(".donate-summary")).toContainText(rm("25.50"));
  await expect(page.locator(".donate-summary")).toContainText("Leg surgery for Bella");
  await expect(page.locator(".donate-summary")).toContainText("Selangor Stray Care");

  await page.goBack();
  await expect(page).toHaveURL("/en/campaigns/bella-leg-surgery/donate?amount=25.5");
  await expect(page.getByRole("radio", { name: "Another amount" })).toBeChecked();
  await expect(page.getByRole("textbox", { name: "Amount in RM" })).toHaveValue("25.5");

  await page.getByRole("link", { name: "Back to the campaign" }).click();
  await expect(page).toHaveURL("/en/campaigns/bella-leg-surgery");
});

test("the Back link of the review page keeps the amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("link", { name: "Back to the amount" }).click();
  await expect(page.getByRole("radio", { name: rm("20") })).toBeChecked();
});
