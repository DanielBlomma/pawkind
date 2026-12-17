import { expect, test } from "@playwright/test";

import { box, campaignName, campaignUrl, locales, messages, openReceipt, shareText, shots } from "./share";
import { shared, stubShare, tabTo } from "./stub";

test.describe("B-43 K1: with the Web Share API, Share opens the share sheet with a text and the campaign link", () => {
  for (const l of locales) {
    test(`/${l} the keyboard shares exactly the text and the campaign link`, async ({ page }) => {
      await stubShare(page);
      const errors = await openReceipt(page, l);
      const t = messages[l];
      await expect(box(page).getByRole("button", { name: t.copyLink })).toHaveCount(0);
      await expect(box(page).getByRole("link")).toHaveCount(0);
      await tabTo(page, t.share);
      await page.keyboard.press("Enter");
      const url = campaignUrl(page, l);
      await expect.poll(() => shared(page)).toEqual([{ text: shareText(l), url }]);
      await shots(page, "k1");
      expect(errors).toEqual([]);
      // The shared link opens the public campaign page.
      const response = await page.goto(url);
      expect(response?.status()).toBe(200);
      await expect(page.locator("main h1")).toHaveText(campaignName[l]);
    });

    test(`/${l} when the donor closes the share sheet, no error shows and Share keeps the focus`, async ({ page }) => {
      await stubShare(page, "AbortError");
      const errors = await openReceipt(page, l);
      await tabTo(page, messages[l].share);
      await page.keyboard.press("Enter");
      await expect.poll(async () => (await shared(page)).length).toBe(1);
      await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
      await expect(box(page).getByRole("button", { name: messages[l].share })).toBeFocused();
      await expect(box(page).getByRole("link")).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});
