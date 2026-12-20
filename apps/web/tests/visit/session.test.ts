import { afterEach, expect, test, vi } from "vitest";

import { uuidPattern } from "../../lib/donationSteps";
import { visitSession } from "../../lib/visitSession";

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

test("the tab keeps one random id in pawkind-visit", () => {
  const id = visitSession();
  expect(id).toMatch(uuidPattern);
  expect(visitSession()).toBe(id);
  expect(sessionStorage.getItem("pawkind-visit")).toBe(id);
});

test("a blocked tab storage gives one id in the page memory and no error", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });
  const id = visitSession();
  expect(id).toMatch(uuidPattern);
  expect(visitSession()).toBe(id);
});
