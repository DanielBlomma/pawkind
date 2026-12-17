import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { box, campaignUrl, locales, messages, openReceipt } from "./share";
import { blockClipboard } from "./stub";

// B-43 K2: a live region speaks only when its text changes. A second copy must clear the text and then show the result again.
// This proves the DOM change, not the speech of a screen reader.
const watch = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { texts: string[] };
    w.texts = [];
    const status = document.querySelector(".donate-share [role=status]")!;
    new MutationObserver(() => void w.texts.push(status.textContent ?? "")).observe(status, { childList: true, subtree: true, characterData: true });
  });
/** The status text was empty, and then it had the result. */
const clearedThenShown = (page: Page, result: string) =>
  page.evaluate((r) => {
    const texts = (window as unknown as { texts: string[] }).texts;
    return texts.includes("") && texts.slice(texts.indexOf("") + 1).includes(r);
  }, result);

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
      await expect.poll(() => clearedThenShown(page, result)).toBe(true);
      await expect(status).toHaveText(result);
      expect(errors).toEqual([]);
    });
  }
}
