import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { referenceOf, storedReceipts, today } from "./helpers";

test("in ms, the receipt shows Simulasi as text, and a language change keeps the receipt", async ({ page }) => {
  await page.goto("/ms/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Saya sudah bayar (simulasi)" }).click();
  const reference = await referenceOf(page);
  await expect(page).toHaveTitle("Resit simulasi – Demo PawKind");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terima kasih atas derma anda");
  await expect(page.locator(".donate-notice")).toContainText("Simulasi");
  const summary = page.locator(".donate-summary");
  await expect(summary).toContainText("PembayaranSimulasi");
  await expect(summary).toContainText(`Tarikh${await today(page, "ms")}`);
  await expect(summary).toContainText("KempenVaksin untuk Milo");

  await page.getByRole("banner").getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(`/en/campaigns/milo-vaccines/donate/receipt?ref=${reference}`);
  await expect(summary).toContainText("PaymentSimulated");
  await expect(summary).toContainText(reference);
  expect(await storedReceipts(page)).toHaveLength(1);
});
