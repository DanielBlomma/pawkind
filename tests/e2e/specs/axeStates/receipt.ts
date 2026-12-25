import { expect } from "@playwright/test";

import type { State } from "./state";
import { blockStorage } from "./steps";

const path = "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST";

/** The actions of the receipt: Follow, Copy link and their errors. */
export const receiptStates: State[] = [
  {
    name: "the receipt after Follow and Copy link",
    path,
    act: async (page, t) => {
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.getByRole("button", { name: t.Donate.follow }).click();
      await page.getByRole("button", { name: t.Donate.copyLink }).click();
      await expect(page.getByText(t.Donate.linkCopied)).toBeVisible();
      await expect(page.getByRole("button", { name: t.Donate.following, pressed: true })).toBeVisible();
    },
  },
  {
    name: "the receipt when the browser blocks the copy and the follow",
    path,
    act: async (page, t) => {
      await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
      await blockStorage(page);
      await page.getByRole("button", { name: t.Donate.copyLink }).click();
      await page.getByRole("button", { name: t.Donate.follow }).click();
      await expect(page.getByText(t.Donate.copyByHand)).toBeVisible();
      await expect(page.getByText(t.Donate.followError)).toBeVisible();
    },
  },
];
