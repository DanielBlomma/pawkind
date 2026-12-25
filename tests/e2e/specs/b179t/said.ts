import type { Page } from "@playwright/test";

declare global {
  interface Window {
    said: string[];
  }
}

/** Runs in the page: each text that the live region of the tips gets, from now. */
function record() {
  const region = document.querySelector('main form div[aria-live="polite"]')!;
  window.said = [];
  const add = () => window.said.push(region.textContent ?? "");
  new MutationObserver(add).observe(region, { childList: true, characterData: true, subtree: true });
}

/** Call it before the photo select: the observer has the first element, so a new element gives no text. */
export const recordLive = (page: Page) => page.evaluate(record);
export const said = (page: Page) => page.evaluate(() => window.said);
