import { expect, type Page } from "@playwright/test";

import { demoKey } from "../demoStore";

type Told = { text: string; stored: string };

declare global {
  interface Window {
    told: Told[];
  }
}

/** Runs in the page: each new text of the save status, with the demo store at that time. */
function record(key: string) {
  window.told = [];
  const regions = [...document.querySelectorAll('main .draft-save-status[role="status"]')];
  const read = () => regions.map((region) => region.textContent).join("");
  function add() {
    const text = read();
    if (text && text !== window.told.at(-1)?.text) window.told.push({ text, stored: localStorage.getItem(key) ?? "" });
  }
  const observer = new MutationObserver(add);
  for (const region of regions) observer.observe(region, { childList: true, characterData: true, subtree: true });
}

export const recordStatus = (page: Page) => page.evaluate(record, demoKey);

const told = async (page: Page) => (await page.evaluate(() => window.told)).map(({ text }) => text);

/** The status said these texts in this sequence, with no other text between them. */
export async function expectTold(page: Page, texts: string[]) {
  await expect.poll(() => told(page)).toEqual(texts);
  return page.evaluate(() => window.told);
}
