import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { proof, tabTo } from "./amount";
import { confirm20, receiptReference, row, storedReceipts, text, widths } from "./helpers";

for (const width of widths) {
  test(`at ${width}: a change of language on the receipt with the keyboard keeps the receipt and shows Simulasi`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const reference = await confirm20(page, "en");

    // The header link "BM Bahasa Melayu"; the footer has a second link with the same name.
    await tabTo(page, page.getByRole("banner").getByRole("link", { name: text.ms.language }));
    await page.keyboard.press("Enter");
    expect(await receiptReference(page, "ms")).toBe(reference);
    await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    await expect(row(page, "Rujukan resit")).toHaveText(reference);
    await expect(row(page, "Pembayaran")).toHaveText("Simulasi");
    await expect(page.locator(".donate-notice").getByText("Simulasi", { exact: true })).toBeVisible();
    expect(await storedReceipts(page)).toHaveLength(1);
    await proof(page, `k2-${width}`, page.getByRole("heading", { level: 1 }));
  });
}

for (const width of widths) {
  test(`k3 proof at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await confirm20(page, "ms");
    await expect(page.locator(".donate-notice").getByText("Simulasi", { exact: true })).toBeVisible();
    await proof(page, `k3-${width}`, page.getByRole("heading", { level: 1 }));
  });
}
