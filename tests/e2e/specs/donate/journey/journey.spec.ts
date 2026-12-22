import { expect } from "@playwright/test";

import { progressText } from "../../campaignText";
import { test } from "../../consoleErrors";
import { recordsWithId } from "../db";
import { receiptRef } from "../steps";
import { donate1250 } from "./donate";
import { findMilo, raisedOnPage, rm, row, tabTo } from "./steps";

/**
 * The donor journey against the API, for each payment method: on a phone, with only the keyboard, a donor finds Milo,
 * donates, gets the receipt of the API, and sees the new raised amount.
 */
for (const method of ["duitnow_qr", "card"] as const) {
  test(`at 390 CSS px a donor finds Milo, donates RM 1,250 with ${method}, gets the receipt and the new raised amount`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en");
    const card = await findMilo(page);
    await tabTo(page, card.getByRole("link", { name: "Vaccines for Milo" }));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vaccines for Milo");
    const before = await raisedOnPage(page);

    await donate1250(page, method);
    const reference = await receiptRef(page);
    await expect(row(page, "Receipt reference")).toHaveText(reference);
    await expect(row(page, "Amount")).toHaveText(rm("1,250"));
    await expect(row(page, "Payment")).toHaveText("Simulated");
    expect(recordsWithId(reference)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 1250, method }]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await tabTo(page, page.getByRole("main").getByRole("link", { name: "Back to the campaign" }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/en/campaigns/milo-vaccines");
    await expect(page.locator(".campaign-progress-text").first()).toHaveText(progressText("en", before + 1250, 500));
    expect(await raisedOnPage(page)).toBe(before + 1250);
  });
}
