import { expect, type Page } from "@playwright/test";

import { demoKey } from "../demoStore";

type Kind = "localStorage" | "sessionStorage";
export const filler = "e2e-filler-";

/** Runs in the page: real keys fill the storage, until it has no space for one more small key. Gives the name of the last error. */
function addKeys({ kind, name }: { kind: Kind; name: string }) {
  let error = "";
  for (let size = 1 << 20, count = 0; size >= 1; count += 1) {
    try {
      window[kind].setItem(`${name}${count}`, "x".repeat(size));
    } catch (reason) {
      error = (reason as DOMException).name;
      size = Math.floor(size / 2);
    }
  }
  return error;
}

/** Fills the storage of the open page with real data. The app and its setItem stay as they are. */
export async function fillStorage(page: Page, kind: Kind) {
  expect(await page.evaluate(addKeys, { kind, name: filler })).toBe("QuotaExceededError");
}

/** Removes only the keys of fillStorage. */
export const freeStorage = (page: Page, kind: Kind) =>
  page.evaluate(({ store, name }) => {
    for (const key of Object.keys(window[store])) if (key.startsWith(name)) window[store].removeItem(key);
  }, { store: kind, name: filler });

/** Runs in the page: the browser refuses a demo store that is 1,000 characters longer. The store stays as it was. */
function writeMore(key: string) {
  const before = localStorage.getItem(key);
  try {
    localStorage.setItem(key, `${before ?? ""}${"x".repeat(1000)}`);
  } catch (reason) {
    return { error: (reason as DOMException).name, same: localStorage.getItem(key) === before };
  }
  return { error: "", same: false };
}

/** The cause of the failed save is the full storage, and not a different fault. */
export async function expectNoSpace(page: Page) {
  expect(await page.evaluate(writeMore, demoKey)).toEqual({ error: "QuotaExceededError", same: true });
}
