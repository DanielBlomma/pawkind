import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { reviewKey } from "../steps";
import { confirmButton, receiptReference, storedReceipts, text } from "./helpers";

type Flag = { blockReceipts: boolean };

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} when the browser does not keep the receipt, an error shows, and one retry makes one receipt with the same reference`, async ({ page }) => {
    await page.addInitScript(() => {
      const setItem = Storage.prototype.setItem;
      (window as unknown as Flag).blockReceipts = true;
      Storage.prototype.setItem = function (key: string, value: string) {
        if (key === "pawkind-receipts" && (window as unknown as Flag).blockReceipts) {
          throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
        }
        return setItem.call(this, key, value);
      };
    });
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
    await confirmButton(page, locale).click();
    await expect(page.locator(".donate-error").getByText(text[locale].confirmError)).toBeVisible();
    const key = await reviewKey(page);
    expect(await storedReceipts(page)).toHaveLength(0);
    // The API has the record. The retry sends the same key and gets the same receipt.
    const [record] = recordsOfKey(key);

    await page.evaluate(() => void ((window as unknown as Flag).blockReceipts = false));
    await confirmButton(page, locale).click();
    expect(await receiptReference(page, locale)).toBe(record.reference);
    expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference: record.reference })]);
    expect(recordsOfKey(key)).toEqual([record]);
  });
}
