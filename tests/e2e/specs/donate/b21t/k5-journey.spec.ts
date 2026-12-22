import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsWithId } from "../db";
import { raisedOnPage, row } from "../journey/steps";
import { donateWithKeys, enter, openMilo } from "./keys";
import { expectNoScroll, expectSeen, locales, picture, widths } from "./seen";
import { texts } from "./texts";

// Criterion 5: the donor journey from browse to receipt against the API, with only the keyboard, in en and ms.
for (const locale of locales) {
  for (const width of widths) {
    test(`B-21 k5 /${locale} at ${width} CSS px: Discover, campaign, amount, check, confirm, receipt of the API`, async ({ page }) => {
      const t = texts[locale];
      await page.setViewportSize({ width, height: 900 });
      const before = await openMilo(page, locale);
      const reference = await donateWithKeys(page, locale, "20");

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
      await expect(row(page, t.payment)).toHaveText(t.simulated);
      await expect(page.locator(".donate-reference")).toHaveText(reference);
      await expectSeen(page.locator(".donate-summary"));
      expect(recordsWithId(reference)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 20, method: "duitnow_qr" }]);
      await expectNoScroll(page, width);
      const name = locale === "en" ? `k5-${width}` : `k5-ms-${width}`;
      await page.screenshot({ path: picture(name), fullPage: true });

      await enter(page, t.campaign);
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines`);
      expect(await raisedOnPage(page)).toBe(before + 20);
    });
  }
}
