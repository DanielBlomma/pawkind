import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { box, messages, openReceipt } from "./share";
import type { Locale } from "./share";
import { stubShare } from "./stub";

// Check the controls first, so axe sees them.
export const states = {
  Share: async (page: Page, l: Locale) => {
    await stubShare(page);
    await openReceipt(page, l);
    await expect(box(page).getByRole("button", { name: messages[l].share })).toBeVisible();
  },
  "Copy link and links": async (page: Page, l: Locale) => {
    await openReceipt(page, l);
    await expect(box(page).getByRole("link")).toHaveCount(3);
  },
  "after Link copied": async (page: Page, l: Locale) => {
    await page.context().grantPermissions(["clipboard-write"]);
    await openReceipt(page, l);
    await box(page).getByRole("button", { name: messages[l].copyLink }).click();
    await expect(box(page).getByRole("status")).toHaveText(messages[l].linkCopied);
  },
};
