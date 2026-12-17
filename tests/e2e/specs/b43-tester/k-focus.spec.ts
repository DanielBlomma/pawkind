import { expect, test } from "@playwright/test";

import { box, locales, messages, openReceipt } from "./share";
import { shared, stubShare, tabTo } from "./stub";

// B-43 K1 and K2 with the keyboard: when the share sheet fails (not a cancel), the donor gets Copy link and the links.
// The focus must not go back to the top of the page.
for (const l of locales) {
  test(`B-43 K1 K2 /${l} after a share error, the focus is on Copy link`, async ({ page }) => {
    await stubShare(page, "NotAllowedError");
    const errors = await openReceipt(page, l);
    const t = messages[l];
    await tabTo(page, t.share);
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await shared(page)).length).toBe(1);
    await expect(box(page).getByRole("link")).toHaveCount(3);
    await expect(box(page).getByRole("button", { name: t.copyLink })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(box(page).getByRole("link", { name: t.shareOnWhatsApp })).toBeFocused();
    expect(errors).toEqual([]);
  });
}
