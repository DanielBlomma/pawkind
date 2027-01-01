import { expect, test } from "vitest";

import { parseAmount } from "../../lib/donation";
import { splitAmount, sponsorOpportunities, sponsorshipLimits } from "../../lib/sponsorship";
import { cents } from "./helpers";

test("splitAmount splits as evenly as possible in whole sen, and the first parts get the rest", () => {
  expect(splitAmount(100, 3)).toEqual([33.34, 33.33, 33.33]);
  expect(splitAmount(500, 2)).toEqual([250, 250]);
  expect(splitAmount(100, 1)).toEqual([100]);
  expect(splitAmount(100.01, 2)).toEqual([50.01, 50]);
  // 2 sen and 4 sen stay: each of the first parts gets 1 sen.
  expect(splitAmount(100.01, 3)).toEqual([33.34, 33.34, 33.33]);
  expect(splitAmount(100, 7)).toEqual([14.29, 14.29, 14.29, 14.29, 14.28, 14.28, 14.28]);
});

test("the sum of the parts is equal to the amount for each count of campaigns", () => {
  for (const amount of [100, 100.01, 333.33, 1000, 1234.56, 49999.99, 50000]) {
    for (let count = 1; count <= sponsorOpportunities.length; count++) {
      const parts = splitAmount(amount, count);
      expect(parts).toHaveLength(count);
      expect(cents(parts)).toBe(Math.round(amount * 100));
      expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(0.01 + 1e-9);
    }
  }
});

test("a sponsorship is RM 100 to RM 50,000", () => {
  expect(sponsorshipLimits).toEqual({ min: 100, max: 50_000 });
  expect(parseAmount("99.99", sponsorshipLimits)).toEqual({ error: "min" });
  expect(parseAmount("100", sponsorshipLimits)).toEqual({ amount: 100 });
  expect(parseAmount("50,000", sponsorshipLimits)).toEqual({ amount: 50000 });
  expect(parseAmount("50000.01", sponsorshipLimits)).toEqual({ error: "max" });
  // The donation limits did not change.
  expect(parseAmount("5")).toEqual({ amount: 5 });
});
