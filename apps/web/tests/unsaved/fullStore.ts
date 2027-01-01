import { vi } from "vitest";

/** The full storage of the browser. tab: also the storage of the tab. Gives the function that makes space again. */
export function fillStorage(tab = false) {
  const original = Storage.prototype.setItem;
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
    if (tab || this === localStorage) throw new DOMException("full", "QuotaExceededError");
    original.call(this, key, value);
  });
  return () => spy.mockRestore();
}
