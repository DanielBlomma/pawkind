import { expect, test } from "@playwright/test";

import { box, campaignUrl, locales, messages, openReceipt } from "./share";
import { blockClipboard } from "./stub";

// B-43 K2: a screen reader announces each copy. A live region speaks only when its content changes in the DOM.
const watch = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const w = window as unknown as { changes: number };
    w.changes = 0;
    const status = document.querySelector(".donate-share [role=status]")!;
    new MutationObserver((list) => void (w.changes += list.length)).observe(status, { childList: true, subtree: true, characterData: true });
  });
const changes = (page: import("@playwright/test").Page) => page.evaluate(() => (window as unknown as { changes: number }).changes);

for (const l of locales) {
  for (const blocked of [false, true]) {
    test(`B-43 K2 /${l} a second Copy link is announced again (clipboard ${blocked ? "blocked" : "allowed"})`, async ({ page, context }) => {
      if (blocked) await blockClipboard(page);
      else await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const errors = await openReceipt(page, l);
      const t = messages[l];
      const result = blocked ? `${t.copyByHand} ${campaignUrl(page, l)}` : t.linkCopied;
      const copy = box(page).getByRole("button", { name: t.copyLink });
      const status = box(page).getByRole("status");
      await copy.press("Enter");
      await expect(status).toHaveText(result);
      await watch(page);
      await copy.press("Enter");
      await expect.poll(() => changes(page)).toBeGreaterThan(0);
      await expect(status).toHaveText(result);
      expect(errors).toEqual([]);
    });
  }
}
