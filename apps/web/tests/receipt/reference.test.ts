import { expect, test } from "vitest";

import { localDate, newReference } from "../../lib/receipts";

test("a sponsorship reference has the prefix SIM and no 0, O, 1 or I", () => {
  for (let i = 0; i < 50; i++) expect(newReference()).toMatch(/^SIM-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
});

test("localDate gives the date in the time zone of the browser as YYYY-MM-DD", () => {
  expect(localDate(new Date(2026, 11, 5, 23, 59))).toBe("2026-12-05");
});
