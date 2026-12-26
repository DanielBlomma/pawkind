import { expect, type Page } from "@playwright/test";

type Region = "status" | "panel";

declare global {
  interface Window {
    heard: Record<Region, string[]>;
  }
}

/** Runs in the page: each new text of the live regions of the editor, one text for each update of a region. */
function record() {
  window.heard = { status: [], panel: [] };
  function add(region: Element) {
    const text = region.textContent!.trim();
    if (text) window.heard[region.role === "status" ? "status" : "panel"].push(text);
  }
  for (const region of document.querySelectorAll("main form :is([role=status], [aria-live=polite])")) {
    new MutationObserver(() => add(region)).observe(region, { childList: true, characterData: true, subtree: true });
  }
}

/** Call it before the typing: the observer has the first regions, so a new region gives no text, as for a screen reader. */
export const recordLive = (page: Page) => page.evaluate(record);

/** From the start of the record, the live regions gave these texts one time each, in this sequence. */
export const expectHeard = (page: Page, texts: Record<Region, string[]>) => expect.poll(() => page.evaluate(() => window.heard)).toEqual(texts);
