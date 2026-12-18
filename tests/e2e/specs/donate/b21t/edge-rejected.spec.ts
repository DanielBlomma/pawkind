import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { receiptRef } from "../steps";
import { enter } from "./keys";
import { locales, picture } from "./seen";
import { expectReviewError } from "./themes";
import { texts } from "./texts";

const receipts = () => Object.values(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")).length;

// The API rejects a donation (409: a used key, another amount): an error, no receipt; then the keyboard donates.
for (const locale of locales) {
  test(`B-21 /${locale} the API rejects the donation: error, no receipt, the keyboard goes back and donates`, async ({ page }) => {
    const t = texts[locale];
    const key = randomUUID();
    const review = `/${locale}/campaigns/milo-vaccines/donate/review`;
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`${review}?amount=20&key=${key}`);
    await enter(page, t.confirm, "button");
    await receiptRef(page);
    await page.goto(`${review}?amount=30&key=${key}`);
    await enter(page, t.confirm, "button");

    await expectReviewError(page, t.rejected, "rejected");
    await expect(page).toHaveURL(`${review}?amount=30&key=${key}`);
    expect(recordsOfKey(key)).toEqual([expect.objectContaining({ amount: 20 })]);
    expect(await page.evaluate(receipts)).toBe(1);
    await page.screenshot({ path: picture(`rejected-${locale}-390`), fullPage: true });

    await enter(page, t.toAmount);
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate?amount=30`);
    await enter(page, t.continue, "button");
    await expect(page).toHaveURL(`${review}?amount=30`);
    await enter(page, t.confirm, "button");
    await receiptRef(page);
    expect(await page.evaluate(receipts)).toBe(2);
  });
}
