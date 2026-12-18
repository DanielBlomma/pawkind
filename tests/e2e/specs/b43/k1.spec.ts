import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { campaignUrl, openReceipt, shareBox, shared, stubShare, tabTo } from "./share";
import { locales, privateData, text } from "./texts";

// K1: with the Web Share API, Share opens the native share sheet with a text and the campaign link.
for (const locale of locales) {
  test(`K1 /${locale} the keyboard opens the share sheet with the text and the link in ${locale}`, async ({ page }) => {
    await stubShare(page);
    await openReceipt(page, locale);
    const t = text[locale];
    await expect(shareBox(page).getByRole("button", { name: t.copy })).toHaveCount(0);
    await expect(shareBox(page).getByRole("link")).toHaveCount(0);
    await tabTo(page, shareBox(page).getByRole("button", { name: t.share }));
    await page.keyboard.press("Enter");
    await expect.poll(() => shared(page)).toEqual([{ text: t.shareText, url: campaignUrl(page, locale) }]);
    expect(JSON.stringify(await shared(page))).not.toMatch(privateData);
  });
}

test("K1 when the donor closes the share sheet, the app shows no error", async ({ page }) => {
  await stubShare(page, "AbortError");
  await openReceipt(page, "en");
  await shareBox(page).getByRole("button", { name: "Share" }).click();
  await expect.poll(async () => (await shared(page)).length).toBe(1);
  // The route announcer of Next.js is an alert outside main, so the check is in main.
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await expect(shareBox(page)).toHaveText("Ask your friends to support Vaccines for Milo.Share");
});
