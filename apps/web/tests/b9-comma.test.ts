import { expect, test } from "vitest";

import { parseAmount } from "../lib/donation";

/**
 * The comma rules of the amount (Daniel, 2026-12-16, choice A). The comma is the thousands separator in en-MY and ms-MY.
 * A comma in the correct positions is valid. A comma in another position, or as a decimal mark, is an error of its own kind.
 */

test.each([
  ["1,000", 1000],
  ["10,000", 10000],
  ["1,000.50", 1000.5],
  ["10,000.00", 10000],
  ["RM 1,000", 1000],
  [" 2,500.5 ", 2500.5],
])("parseAmount(%j) accepts the comma between thousands and gives %d", (input, amount) => {
  expect(parseAmount(input)).toEqual({ amount });
});

const commaInputs = ["25,50", "1,00", "10,00,0", "1,0000", ",100", "100,", "1,000,"];

test.each(commaInputs)("parseAmount(%j) gives the comma error, not the number error", (input) => {
  const result = parseAmount(input);
  expect(result).toHaveProperty("error");
  const kind = (result as { error: string }).error;
  // One error kind for all wrong commas, and not one of the kinds that the other inputs give.
  expect(kind).toBe((parseAmount("25,50") as { error: string }).error);
  expect(["required", "format", "min", "max"]).not.toContain(kind);
});

test.each([
  ["10,000.01", { error: "max" }],
  ["20,000", { error: "max" }],
  ["10,000.001", { error: "format" }],
  ["abc", { error: "format" }],
  ["-5", { error: "format" }],
  ["0", { error: "min" }],
  ["4.99", { error: "min" }],
  ["", { error: "required" }],
])("parseAmount(%j) keeps the other rules and gives %j", (input, result) => {
  expect(parseAmount(input)).toEqual(result);
});
