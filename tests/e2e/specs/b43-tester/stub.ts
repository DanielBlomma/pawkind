import type { Page } from "@playwright/test";

/** A Web Share API that records each call in window.shared and rejects with the given error name. */
export async function stubShare(page: Page, errorName?: string) {
  await page.addInitScript((name) => {
    const w = window as unknown as { shared: ShareData[] };
    w.shared = [];
    navigator.share = async (data?: ShareData) => {
      w.shared.push(data ?? {});
      if (name) throw new DOMException("stub", name);
    };
    navigator.canShare = () => true;
  }, errorName);
}

export const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared);

/** A browser that does not let the app write to the clipboard. */
export async function blockClipboard(page: Page) {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new DOMException("stub", "NotAllowedError"));
  });
}

/** Presses Tab until the target has the focus, so only the keyboard moves the focus. */
export async function tabTo(page: Page, name: string) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate((n) => document.activeElement?.closest(".donate-share") && document.activeElement.textContent === n, name)) return;
  }
  throw new Error(`Tab did not reach ${name}`);
}

/** The href of each share link, in sequence. */
export const hrefs = (page: Page) => page.locator(".donate-share a").evaluateAll((all) => all.map((a) => a.getAttribute("href")!));
