import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { all, places, shown, text } from "./places";

// B-73 K2: a card shows the first 2 labels in the fixed priority.
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, a card shows the first 2 labels", (locale) => {
  renderIn(locale, places.card(all, locale));
  expect(shown()).toEqual(text[locale].slice(0, 2));
});

test("a card keeps the priority when fewer labels apply", () => {
  renderIn("en", places.card(["verifiedNeed", "new"]));
  expect(shown()).toEqual(["Verified need", "New"]);
});
