import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { proof } from "./amount";
import { sentKey } from "./api";
import { confirmButton, receiptReference, row, storedReceipts, widths } from "./helpers";

for (const width of widths) {
  test(`k2 proof at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
    const key = await sentKey(page, () => confirmButton(page, "en").dblclick());
    const reference = await receiptReference(page, "en");
    await page.reload();
    await expect(row(page, "Receipt reference")).toHaveText(reference);
    expect(await storedReceipts(page)).toHaveLength(1);
    expect(recordsOfKey(key)).toHaveLength(1);
    await proof(page, `k2-${width}`, page.locator(".donate-summary"));
  });
}
