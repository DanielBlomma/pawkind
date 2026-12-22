import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { referenceOf, tabTo } from "./helpers";

test("a keyboard user opens the sponsor page from the receipt and goes back to the campaign", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines/donate/review?amount=20");
  await tabTo(page, page.getByRole("button", { name: "Saya sudah bayar (simulasi)" }));
  await page.keyboard.press("Enter");
  await referenceOf(page);

  await tabTo(page, page.getByRole("main").getByRole("link", { name: "Taja", exact: true }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/ms/campaigns/milo-vaccines/sponsor");
  await expect(page).toHaveTitle("Taja Milo – Demo PawKind");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Taja Milo");
  const later = "Tajaan bulanan akan datang dalam versi demo yang akan datang. Halaman ini tidak mengambil wang.";
  await expect(page.getByText(later)).toBeVisible();
  await expect(page.locator("main").locator("form, input, select, textarea, button")).toHaveCount(0);

  await tabTo(page, page.getByRole("link", { name: "Kembali ke kempen" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/ms/campaigns/milo-vaccines");
});
