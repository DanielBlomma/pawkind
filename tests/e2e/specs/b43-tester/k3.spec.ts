import { expect, test } from "@playwright/test";

import { box, campaignUrl, locales, openReceipt, ref, shareText, shots } from "./share";
import { hrefs, shared, stubShare } from "./stub";

// The receipt: SIM-ABCD-WXYZ, RM 4,321, 15 December 2026. No share value may contain them.
const privateData = /SIM-|ABCD|WXYZ|RM|4[,.\s]?321|2026|ref=|receipt|donate/i;

/** Each link as [host and path, the parameters with their decoded values]. */
const parts = (href: string) => {
  const u = new URL(href);
  return [u.origin + u.pathname, [...u.searchParams.entries()]];
};

test.describe("B-43 K3: the shared text and link have no amount, no receipt reference and no personal data", () => {
  for (const l of locales) {
    test(`/${l} the native share data is only the text and the campaign link`, async ({ page }) => {
      await stubShare(page);
      await openReceipt(page, l);
      await expect(page.getByRole("main")).toContainText(ref);
      await box(page).getByRole("button").click();
      const url = campaignUrl(page, l);
      expect(new URL(url).search + new URL(url).hash).toBe("");
      await expect.poll(() => shared(page)).toEqual([{ text: shareText(l), url }]);
      expect(`${shareText(l)} ${url}`).not.toMatch(privateData);
    });

    test(`/${l} the three links have only the text and the campaign link`, async ({ page }) => {
      await openReceipt(page, l);
      const url = campaignUrl(page, l);
      const text = shareText(l);
      const links = await hrefs(page);
      expect(links.map(parts)).toEqual([
        ["https://wa.me/", [["text", `${text} ${url}`]]],
        ["https://www.facebook.com/sharer/sharer.php", [["u", url]]],
        ["https://x.com/intent/post", [["text", text], ["url", url]]],
      ]);
      for (const href of links) expect(decodeURIComponent(href).replace(/^https:\/\/[^/]+/, "")).not.toMatch(privateData);
      await shots(page, "k3");
    });
  }
});
