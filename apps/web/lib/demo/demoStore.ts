import { parseDemo } from "./demoParse";
import type { DemoData } from "./demoTypes";
import { resetUnsaved } from "./unsavedDemo";

/**
 * The one demo store of the browser (#3517): the demo campaigns and the demo updates in localStorage, so each tab of the
 * browser sees the same demo. It has no API call: the demo data never leaves the browser (#3112).
 */
export const demoKey = "pawkind-demo";
/** The event of a change of the demo store in this tab. */
export const changeEvent = "pawkind-demo-change";

/** The stored text, or null when the browser does not allow the storage. */
export function readDemoText(): string | null {
  try {
    return localStorage.getItem(demoKey);
  } catch {
    return null;
  }
}

export const readDemo = (): DemoData => parseDemo(localStorage.getItem(demoKey));

/** Keeps the demo data. It throws when the storage is not allowed or full. */
export function writeDemo(data: DemoData | null) {
  if (data) localStorage.setItem(demoKey, JSON.stringify(data));
  else localStorage.removeItem(demoKey);
  window.dispatchEvent(new Event(changeEvent));
}

/**
 * Runs one change of the demo store from the read to the write under one Web Lock of all tabs, so that two tabs never
 * lose a change and a reset never comes back. Without Web Locks, it rejects and changes nothing: the page shows its
 * storage error.
 */
export function changeDemo<T>(change: () => T): Promise<T> {
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  if (!locks) return Promise.reject(new Error("The browser has no Web Locks"));
  return locks.request(demoKey, async () => change());
}

/** Removes all demo data, also the unsaved campaign of this tab: the demo shows its start state. It rejects when the storage is not allowed. */
export const resetDemo = () =>
  changeDemo(() => {
    writeDemo(null);
    resetUnsaved();
  });
