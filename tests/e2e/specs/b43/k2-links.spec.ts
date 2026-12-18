import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { campaignUrl, openReceipt, shareBox, tabTo } from "./share";
import { locales, privateData, text } from "./texts";

// K2: without the Web Share API, the donor gets links for WhatsApp, Facebook and X.
for (const locale of locales) {
  test(`K2 /${locale} the links are plain links to WhatsApp, Facebook and X with the text and the link`, async ({ page }) => {
    await openReceipt(page, locale);
    const t = text[locale];
    const url = campaignUrl(page, locale);
    const links = shareBox(page).getByRole("link");
    await expect(links).toHaveText([...t.links]);
    const hrefs = await links.evaluateAll((elements) => elements.map((a) => a.getAttribute("href")!));
    expect(hrefs).toEqual([
      `https://wa.me/?text=${encodeURIComponent(`${t.shareText} ${url}`)}`,
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      `https://x.com/intent/post?text=${encodeURIComponent(t.shareText)}&url=${encodeURIComponent(url)}`,
    ]);
    for (const href of hrefs) expect(decodeURIComponent(href)).not.toMatch(privateData);
    for (const name of t.links) await tabTo(page, shareBox(page).getByRole("link", { name }));
  });
}
