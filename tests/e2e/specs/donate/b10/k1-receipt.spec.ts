import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsOfKey } from "../db";
import { chooseAmount } from "./amount";
import { sentKey } from "./api";
import { confirmButton, receiptReference, rm, row, storedReceipts, text } from "./helpers";

// K1: one confirmation gives one receipt with a reference, the amount in RM, the campaign and the date.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale} the receipt shows the reference, the amount, the campaign and the date of one confirmation`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate`);
    await chooseAmount(page, locale, "20");
    const key = await sentKey(page, () => confirmButton(page, locale).click());
    const reference = await receiptReference(page, locale);
    const t = text[locale];

    await expect(row(page, t.reference)).toHaveText(reference);
    await expect(row(page, t.amount)).toHaveText(rm("20"));
    await expect(row(page, t.campaign)).toHaveText(t.milo);
    const today = await page.evaluate((tag) => new Intl.DateTimeFormat(tag, { dateStyle: "long" }).format(new Date()), `${locale}-MY`);
    await expect(row(page, t.date)).toHaveText(today);
    for (const term of [t.reference, t.amount, t.campaign, t.date]) await expect(row(page, term)).toBeVisible();
    expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference, campaignId: "milo-vaccines", amount: 20, method: "duitnow_qr" })]);
    // The receipt is the record of the API.
    expect(recordsOfKey(key)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 20, method: "duitnow_qr" }]);
  });
}
