import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

test("the language switch keeps the user on the same page", async ({ page }) => {
  await page.goto("/en/help");
  await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Bahasa Melayu" }).click();
  await expect(page).toHaveURL("/ms/help");
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await expect(page.getByRole("heading", { level: 1, name: "Bantuan" })).toBeVisible();

  await page.getByRole("navigation", { name: "Bahasa" }).getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL("/en/help");
  await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
});

test.describe("a browser in Malaysia with Malay as its language", () => {
  test.use({ locale: "ms-MY", timezoneId: "Asia/Kuala_Lumpur" });

  test("the English page stays English, also after a reload", async ({ page }) => {
    await page.goto("/en/help");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL("/en/help");
    await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
  });
});

test.describe("a browser in the United States with English as its language", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" });

  test("the switch to Bahasa Melayu works and stays", async ({ page }) => {
    await page.goto("/en/settings");
    await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Bahasa Melayu" }).click();
    await expect(page).toHaveURL("/ms/settings");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Tetapan" })).toBeVisible();
  });
});
