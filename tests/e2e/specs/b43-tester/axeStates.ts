import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { box, messages, openReceipt } from "./share";
import type { Locale } from "./share";
import { stubShare } from "./stub";

/** Copy link and the three links are visible. */
async function fallbackVisible(page: Page, l: Locale) {
  const t = messages[l];
  for (const name of [t.shareOnWhatsApp, t.shareOnFacebook, t.shareOnX]) await expect(box(page).getByRole("link", { name })).toBeVisible();
  await expect(box(page).getByRole("button", { name: t.copyLink })).toBeVisible();
}

// Each state: how to open it, and the controls that must be visible before each axe scan.
export const states = {
  Share: {
    open: async (page: Page, l: Locale) => {
      await stubShare(page);
      await openReceipt(page, l);
    },
    visible: async (page: Page, l: Locale) => {
      await expect(box(page).getByRole("button", { name: messages[l].share })).toBeVisible();
      await expect(box(page).getByRole("link")).toHaveCount(0);
    },
  },
  "Copy link and links": { open: openReceipt, visible: fallbackVisible },
  "after Link copied": {
    open: async (page: Page, l: Locale) => {
      await page.context().grantPermissions(["clipboard-write"]);
      await openReceipt(page, l);
      await box(page).getByRole("button", { name: messages[l].copyLink }).click();
    },
    visible: async (page: Page, l: Locale) => {
      await fallbackVisible(page, l);
      await expect(box(page).getByRole("status")).toHaveText(messages[l].linkCopied);
      await expect(box(page).getByRole("status")).toBeVisible();
    },
  },
};
