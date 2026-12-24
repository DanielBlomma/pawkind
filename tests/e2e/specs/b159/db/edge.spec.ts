import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { expectedGroups } from "../proofExpect";
import { openSaved } from "../proofOpen";
import { only, savedAttrs, wrongAttrs } from "../proofPick";

// plan-b159 T2, the edge cases of the draft editor sources. A db spec, because it adds an approved shelter (#3385).
// Edge case: a draft on the page in its own language. No value and no label gets a wrong lang.
for (const locale of ["ms", "en"] as const) {
  test(`a draft saved in ${locale}, on the ${locale} page: values and labels in ${locale}`, async ({ page }) => {
    test.setTimeout(90_000);
    const { html, groups } = await openSaved(page, locale, locale);
    expect(html).toBe(locale);
    expect(only(groups)).toEqual(expectedGroups(locale, locale));
    expect(wrongAttrs(groups, locale)).toEqual([]);
  });
}

// Edge case: only one of the two values. The age is optional; the care need is required.
test("a draft saved in ms with no age, on the en page: no age row, the care need in ms", async ({ page }) => {
  test.setTimeout(90_000);
  const facts = { name: "Luna", age: "", care: "Pembedahan kaki", target: "1,500" };
  const { groups } = await openSaved(page, "ms", "en", facts);
  const expected = expectedGroups("ms", "en", facts);
  expect(expected[1].items.map(({ tag }) => tag)).toEqual(["DT", "DD", "DT", "DD"]);
  expect(only(groups)).toEqual(expected);
  expect(savedAttrs(groups, facts)).toEqual(["ms", "ms"]);
  expect(wrongAttrs(groups, "en", facts)).toEqual([]);
});
