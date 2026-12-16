import { expect, test } from "vitest";

import { formatMoney } from "../lib/money";

// Intl puts a no-break space (U+00A0) between "RM" and the number.
test.each(["en", "ms"] as const)("RM 20 has the correct format in %s", (locale) => {
  expect(formatMoney(20, locale)).toBe("RM\u00a020");
});

test.each(["en", "ms"] as const)("an amount with cents keeps two decimals in %s", (locale) => {
  expect(formatMoney(1234.5, locale)).toBe("RM\u00a01,234.50");
});

test.each(["en", "ms"] as const)("a large amount has group separators and no decimals in %s", (locale) => {
  expect(formatMoney(1_000_000, locale)).toBe("RM 1,000,000");
});
