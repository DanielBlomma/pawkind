import { expect, type Locator } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsWithId } from "../db";
import { receiptRef } from "../steps";
import { allRecords } from "./count";
import { locales } from "./seen";
import { texts } from "./texts";

const fast = {
  "a double click": (button: Locator) => button.dblclick(),
  "two Enter keys": async (button: Locator) => {
    await expect(button).toBeEnabled();
    await button.focus();
    await button.page().keyboard.press("Enter");
    await button.page().keyboard.press("Enter");
  },
};

// Confirm pushed two times fast makes one record and one receipt.
for (const locale of locales) {
  for (const [how, push] of Object.entries(fast)) {
    test(`B-21 /${locale} ${how} on Confirm makes one record in the API`, async ({ page }) => {
      const t = texts[locale];
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=45`);
      const before = allRecords();
      await push(page.getByRole("main").getByRole("button", { name: t.confirm }));
      const reference = await receiptRef(page);
      const receipts = await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem("pawkind-receipts") ?? "{}")));
      expect(receipts).toEqual([reference]);
      expect(recordsWithId(reference)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 45, method: "duitnow_qr" }]);
      // A late second request must not add a record.
      await page.waitForTimeout(1500);
      expect(allRecords()).toBe(before + 1);
    });
  }
}
