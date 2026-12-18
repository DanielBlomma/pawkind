import { expect } from "@playwright/test";

import { notice, rows, test } from "./steps";

test("in ms, the errors show, the confirmation says Simulasi, and the public progress does not change", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines");
  const progress = await page.locator(".campaign-progress-text").first().textContent();

  await page.goto("/ms/sponsors");
  await page.getByRole("textbox", { name: "Jumlah dalam RM" }).fill("50");
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Pilih satu kempen atau lebih");
  await expect(page.getByRole("checkbox").first()).toBeFocused();

  await page.getByRole("checkbox", { name: "Vaksin untuk Milo" }).check();
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await expect(page.getByText("Jumlah terlalu kecil. Masukkan jumlah dari RM 100 hingga RM 50,000")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Jumlah dalam RM" })).toBeFocused();

  await page.getByRole("textbox", { name: "Jumlah dalam RM" }).fill("50,000");
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await page.getByRole("button", { name: "Sahkan tajaan simulasi" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terima kasih atas tajaan anda");
  await expect(notice(page)).toContainText("Simulasi");
  expect((await rows(page)).slice(2)).toEqual([
    ["Pembayaran", "Simulasi"],
    ["Vaksin untuk Milo – Paws Haven KL", "RM 50,000"],
    ["Jumlah keseluruhan", "RM 50,000"],
  ]);

  await page.goto("/ms/campaigns/milo-vaccines");
  await expect(page.locator(".campaign-progress-text").first()).toHaveText(progress!);
});
