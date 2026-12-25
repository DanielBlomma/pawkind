import { parseDemo, type DemoData } from "./demoTypes";

/**
 * The one demo store of the browser (#3517): the demo campaigns and the demo updates in localStorage, so each tab of the
 * browser sees the same demo. It has no API call: the demo data never leaves the browser (#3112).
 */
export const demoKey = "pawkind-demo";
const changeEvent = "pawkind-demo-change";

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
export function writeDemo(data: DemoData) {
  localStorage.setItem(demoKey, JSON.stringify(data));
  window.dispatchEvent(new Event(changeEvent));
}

/** Removes all demo data, so the demo shows its start state. It throws when the storage is not allowed. */
export function resetDemo() {
  localStorage.removeItem(demoKey);
  window.dispatchEvent(new Event(changeEvent));
}

/** Calls back after a change in this tab, or in another tab of the browser (the storage event). */
export function subscribeDemo(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === demoKey || event.key === null) callback();
  };
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(changeEvent, callback);
    window.removeEventListener("storage", onStorage);
  };
}
