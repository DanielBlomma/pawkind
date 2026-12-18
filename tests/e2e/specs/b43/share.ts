import { expect, type Locator, type Page } from "@playwright/test";

import { saveReceipt } from "../pages";
import { receiptPath, type Locale } from "./texts";

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. */
export async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** A Web Share API that keeps the shared data in window.shared, or rejects with the given error name. */
export async function stubShare(page: Page, errorName?: string) {
  await page.addInitScript((name) => {
    const target = window as unknown as { shared: ShareData[] };
    target.shared = [];
    navigator.share = async (data?: ShareData) => {
      target.shared.push(data ?? {});
      if (name) throw new DOMException("stub", name);
    };
    navigator.canShare = () => true;
  }, errorName);
}

/** A clipboard that rejects each copy. */
export const blockClipboard = (page: Page) =>
  page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new DOMException("stub", "NotAllowedError"));
  });

export const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared);
export const shareBox = (page: Page) => page.locator(".donate-share");
export const campaignUrl = (page: Page, locale: Locale) => new URL(`/${locale}/campaigns/milo-vaccines`, page.url()).href;

export async function openReceipt(page: Page, locale: Locale) {
  await saveReceipt(page);
  await page.goto(receiptPath(locale));
  await expect(page.locator("main h1")).toBeVisible();
}
