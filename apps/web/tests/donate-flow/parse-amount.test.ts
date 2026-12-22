import { expect, test } from "vitest";

import { parseAmount } from "../../lib/donation";

test.each([
  ["20", { amount: 20 }],
  [" 25.5 ", { amount: 25.5 }],
  ["RM 25.50", { amount: 25.5 }],
  ["rm10", { amount: 10 }],
  ["5", { amount: 5 }],
  ["10000", { amount: 10000 }],
  ["", { error: "required" }],
  [undefined, { error: "required" }],
  ["abc", { error: "format" }],
  ["-20", { error: "format" }],
  ["20.555", { error: "format" }],
  ["1,000", { amount: 1000 }],
  ["RM 10,000.00", { amount: 10000 }],
  ["25,50", { error: "comma" }],
  ["1,0000", { error: "comma" }],
  ["10,000.001", { error: "format" }],
  ["20,000", { error: "max" }],
  ["1e3", { error: "format" }],
  ["4.99", { error: "min" }],
  ["0", { error: "min" }],
  ["10000.01", { error: "max" }],
] as const)("parseAmount(%j) gives %j", (input, result) => {
  expect(parseAmount(input)).toEqual(result);
});
