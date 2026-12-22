import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsWithId } from "../db";
import { row } from "../journey/steps";
import { receiptRef } from "../steps";
import { expectNoScroll, expectSeen, expectTargets, locales, picture, widths } from "./seen";
import { texts } from "./texts";

// Criterion 3: the review and the receipt say that the payment is simulated. A reload keeps the same receipt.
for (const locale of locales) {
  for (const width of widths) {
    test(`B-21 k3 /${locale} at ${width} CSS px: the receipt of the API says Simulated, also after a reload`, async ({ page }) => {
      const t = texts[locale];
      const main = page.getByRole("main");
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=25`);
      await expectSeen(main.getByText(t.notice));
      await main.getByRole("button", { name: t.confirm }).click();
      const reference = await receiptRef(page);

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
      await expectSeen(main.getByText(t.notice));
      await expect(row(page, t.payment)).toHaveText(t.simulated);
      await expectSeen(row(page, t.payment));
      await expectTargets(page);
      await expectNoScroll(page, width);
      const shown = (await page.locator(".donate-summary").textContent()) ?? "";
      await page.screenshot({ path: picture(locale === "en" ? `k3-${width}` : `k3-ms-${width}`), fullPage: true });

      await page.reload();
      await expect(page.locator(".donate-summary")).toHaveText(shown);
      await expectSeen(main.getByText(t.notice));
      expect(recordsWithId(reference)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 25, method: "duitnow_qr" }]);
    });
  }
}
