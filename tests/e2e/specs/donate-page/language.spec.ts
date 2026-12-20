import { expect, test, type Page } from "@playwright/test";

import { rm } from "./steps";

const notice = "Pembayaran simulasi – tiada wang sebenar berpindah";

test("in ms, the notice, the error and the review page are in Malay", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines/donate");
  await expect(page.getByRole("status")).toContainText(notice);
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Pilih jumlah, atau pilih Jumlah lain dan masukkannya");
  await page.getByRole("radio", { name: rm("20") }).check();
  await page.getByRole("button", { name: "Teruskan untuk semak" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Semak derma anda");
  await expect(page.getByRole("status")).toContainText(notice);
  await expect(page.locator(".donate-summary")).toContainText("Vaksin untuk Milo");
});

// The header link "EN English" or "BM Bahasa Melayu" (the footer has one more).
const header = (page: Page, name: string) =>
  page.getByRole("banner").getByRole("link", { name });

test("a language change on the review page keeps the amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=50");
  await header(page, "Bahasa Melayu").click();
  await expect(page).toHaveURL("/ms/campaigns/milo-vaccines/donate/review?amount=50");
  await expect(page.locator(".donate-summary")).toContainText(rm("50"));
  await header(page, "English").click();
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines/donate/review?amount=50");
});

test("a language change on the amount step keeps the amount", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate?amount=50");
  await header(page, "Bahasa Melayu").click();
  await expect(page).toHaveURL("/ms/campaigns/milo-vaccines/donate?amount=50");
  await expect(page.getByRole("radio", { name: rm("50") })).toBeChecked();
});
