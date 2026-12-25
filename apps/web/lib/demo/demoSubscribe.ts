import { changeEvent, demoKey } from "./demoStore";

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
