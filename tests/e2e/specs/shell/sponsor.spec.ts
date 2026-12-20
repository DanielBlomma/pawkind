import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

test("the sponsor page in ms shows the category filter, the campaign checkboxes and the amount field, not the placeholder", async ({ page }) => {
  await page.goto("/ms/sponsors");
  await expect(page.getByRole("heading", { level: 1, name: "Taja kempen haiwan" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Jenis bantuan" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Vaksin untuk Milo" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Jumlah dalam RM" })).toBeVisible();
  await expect(page.getByText("Halaman ini belum siap.")).toHaveCount(0);
  await expect(page).toHaveTitle("Untuk penaja – Demo PawKind");
});
