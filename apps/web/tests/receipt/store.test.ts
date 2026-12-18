import { beforeEach, expect, test } from "vitest";

import { findReceipt, parseReceipts, readStoredReceipts } from "../../lib/receipts";
import { saveReceipt } from "../../lib/saveReceipt";

beforeEach(() => sessionStorage.clear());

const ref = "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80";
const milo20 = { campaignId: "milo-vaccines", amount: 20 };

test.each([null, "", "not json", "[]", "42"])("stored text %j gives no receipts", (stored) => {
  expect(parseReceipts(stored)).toEqual({});
});

test("saveReceipt keeps each receipt, and findReceipt finds it only for its campaign", () => {
  const first = saveReceipt(ref, milo20, new Date(2026, 11, 16));
  saveReceipt("other", { campaignId: "bella-leg-surgery", amount: 50 });
  const stored = readStoredReceipts();
  expect(findReceipt(stored, ref, "milo-vaccines")).toEqual({ reference: ref, ...milo20, date: "2026-12-16" });
  expect(first).toEqual(findReceipt(stored, ref, "milo-vaccines"));
  expect(findReceipt(stored, "other", "bella-leg-surgery")?.amount).toBe(50);
  expect(findReceipt(stored, ref, "bella-leg-surgery")).toBeUndefined();
  expect(findReceipt(stored, "toString", "milo-vaccines")).toBeUndefined();
});

test("a second save of the same donation keeps no copy, and another donation with the reference throws", () => {
  const first = saveReceipt(ref, milo20, new Date(2026, 11, 16));
  expect(saveReceipt(ref, milo20, new Date(2026, 11, 17))).toEqual(first);
  expect(() => saveReceipt(ref, { campaignId: "milo-vaccines", amount: 50 })).toThrow();
  expect(() => saveReceipt(ref, { campaignId: "bella-leg-surgery", amount: 20 })).toThrow();
  expect(Object.values(parseReceipts(readStoredReceipts()))).toEqual([first]);
});
