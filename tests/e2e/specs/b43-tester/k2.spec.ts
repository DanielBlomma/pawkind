import { expect, test } from "@playwright/test";

import { box, campaignUrl, locales, messages, openReceipt, shots } from "./share";
import { blockClipboard, tabTo } from "./stub";

test.describe("B-43 K2: without the Web Share API, Copy link copies the campaign link and the status says it", () => {
  for (const l of locales) {
    test(`/${l} Copy link with the keyboard`, async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const errors = await openReceipt(page, l);
      const t = messages[l];
      expect(await page.evaluate(() => typeof navigator.share)).toBe("undefined");
      await expect(box(page).getByRole("button", { name: t.share, exact: true })).toHaveCount(0);
      // The live region is on the page before the press, so a screen reader hears the change.
      const status = box(page).getByRole("status");
      await expect(status).toHaveText("");
      await tabTo(page, t.copyLink);
      await page.keyboard.press("Enter");
      await expect(status).toHaveText(t.linkCopied);
      await expect(status).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(campaignUrl(page, l));
      await shots(page, "k2");
      expect(errors).toEqual([]);
    });

    test(`/${l} a blocked clipboard shows the link to copy by hand`, async ({ page }) => {
      await blockClipboard(page);
      const errors = await openReceipt(page, l);
      await tabTo(page, messages[l].copyLink);
      await page.keyboard.press("Enter");
      const status = box(page).getByRole("status");
      await expect(status).toHaveText(`${messages[l].copyByHand} ${campaignUrl(page, l)}`);
      await expect(status.getByText(campaignUrl(page, l))).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
});
