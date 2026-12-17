import { expect, test } from "@playwright/test";

import { box, campaignUrl, locales, messages, openReceipt, shareText } from "./share";
import { hrefs, tabTo } from "./stub";

test.describe("B-43 K2: without the Web Share API, the donor gets plain links for WhatsApp, Facebook and X", () => {
  for (const l of locales) {
    test(`/${l} the three links in sequence, with the keyboard`, async ({ page }) => {
      const errors = await openReceipt(page, l);
      const t = messages[l];
      const links = box(page).getByRole("link");
      const names = [t.shareOnWhatsApp, t.shareOnFacebook, t.shareOnX];
      await expect(links).toHaveText(names);
      for (const name of names) await tabTo(page, name);
      const url = campaignUrl(page, l);
      expect(await hrefs(page)).toEqual([
        `https://wa.me/?text=${encodeURIComponent(`${shareText(l)} ${url}`)}`,
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
        `https://x.com/intent/post?text=${encodeURIComponent(shareText(l))}&url=${encodeURIComponent(url)}`,
      ]);
      // Plain links in the same tab: no new window and no script.
      await expect(links.and(page.locator("[target], [onclick]"))).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});
