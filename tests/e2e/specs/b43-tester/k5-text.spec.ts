import { expect, test } from "@playwright/test";

import { box, campaignName, locales, messages, openReceipt, shareText } from "./share";
import { stubShare } from "./stub";

const keys = ["shareHint", "share", "copyLink", "linkCopied", "copyByHand", "shareOnWhatsApp", "shareOnFacebook", "shareOnX", "shareText"] as const;

test("B-43 K5: each share text has an en and an ms text, and the ms text is not the en text", () => {
  for (const key of keys) {
    expect(messages.en[key], key).toBeTruthy();
    expect(messages.ms[key], key).toBeTruthy();
    expect(messages.ms[key], key).not.toBe(messages.en[key]);
  }
});

for (const l of locales) {
  test(`B-43 K5 /${l} the page shows the share texts of ${l}`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openReceipt(page, l);
    const t = messages[l];
    const hint = t.shareHint.replace(/<\/?n>/g, "").replace("{campaign}", campaignName[l]);
    await box(page).getByRole("button").click();
    await expect(box(page)).toHaveText(hint + t.copyLink + t.linkCopied + t.shareOnWhatsApp + t.shareOnFacebook + t.shareOnX);
    const native = await context.newPage();
    await stubShare(native);
    await openReceipt(native, l);
    await expect(box(native)).toHaveText(hint + t.share);
    expect(shareText(l)).toContain(campaignName[l]);
  });
}
