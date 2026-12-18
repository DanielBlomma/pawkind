import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { blockClipboard, campaignUrl, openReceipt, shareBox, tabTo } from "./share";
import { locales, text } from "./texts";

// K2: without the Web Share API, the donor gets Copy link.
for (const locale of locales) {
  test(`K2 /${locale} Copy link copies the campaign link, and the status says it`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openReceipt(page, locale);
    expect(await page.evaluate(() => typeof navigator.share)).toBe("undefined");
    const t = text[locale];
    const status = shareBox(page).getByRole("status");
    await expect(status).toHaveText("");
    await tabTo(page, shareBox(page).getByRole("button", { name: t.copy }));
    await page.keyboard.press("Enter");
    await expect(status).toHaveText(t.copied);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(campaignUrl(page, locale));
  });
}

test("K2 when the browser blocks the clipboard, the status shows the link to copy by hand", async ({ page }) => {
  await blockClipboard(page);
  await openReceipt(page, "en");
  await tabTo(page, shareBox(page).getByRole("button", { name: "Copy link" }));
  await page.keyboard.press("Enter");
  const status = shareBox(page).getByRole("status");
  await expect(status).toHaveText(`Copy the link by hand: ${campaignUrl(page, "en")}`);
  await expect(status.locator(".donate-share-url")).toBeVisible();
});
