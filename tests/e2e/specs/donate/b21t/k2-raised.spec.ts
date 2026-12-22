import { expect } from "@playwright/test";

import { cardAmountText, progressText } from "../../campaignText";
import { test } from "../../consoleErrors";
import { recordsWithId } from "../db";
import { raisedOnPage } from "../journey/steps";
import { donateWithMouse } from "./mouse";
import { expectSeen, locales, picture, widths } from "./seen";
import { texts } from "./texts";

// Criterion 2: one donation of RM 37.50 changes the raised amount by RM 37.50, on the campaign page and on Discover.
for (const locale of locales) {
  for (const width of widths) {
    test(`B-21 k2 /${locale} at ${width} CSS px: the raised amount of Milo grows by the donated RM 37.50`, async ({ page }) => {
      const t = texts[locale];
      const main = page.getByRole("main");
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/campaigns/milo-vaccines`);
      const before = await raisedOnPage(page);
      const after = Math.round((before + 37.5) * 100) / 100;

      const reference = await donateWithMouse(page, locale, "37.50");
      expect(recordsWithId(reference)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 37.5, method: "duitnow_qr" }]);

      await main.getByRole("link", { name: t.discover }).click();
      const card = page.locator(".browse-card").filter({ hasText: t.milo });
      await expect(card.locator(".card-amount")).toHaveText(cardAmountText(locale, after, 500));
      await card.getByRole("link", { name: t.milo }).click();
      await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines`);
      const progress = main.locator(".campaign-progress-text").first();
      await expect(progress).toHaveText(progressText(locale, after, 500));
      expect(await raisedOnPage(page)).toBe(after);
      await expectSeen(progress);
      await progress.scrollIntoViewIfNeeded();
      await page.screenshot({ path: picture(locale === "en" ? `k2-${width}` : `k2-ms-${width}`) });
    });
  }
}
