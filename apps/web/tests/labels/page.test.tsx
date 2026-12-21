import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { all, places, shown, text } from "./places";

// B-73 K2 and K3: the campaign page shows all labels; each label is text with a decorative icon; no label, no area.
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the campaign page shows all labels in the fixed priority", (locale) => {
  renderIn(locale, places.page(all));
  expect(shown()).toEqual(text[locale]);
});

test("each label is its text with an icon that screen readers skip", () => {
  renderIn("en", places.page(all));
  for (const item of document.querySelectorAll(".campaign-labels > li")) {
    const icon = item.querySelector("svg")!;
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.getAttribute("focusable")).toBe("false");
    expect(icon.textContent).toBe("");
  }
});

test.each([[[]], [undefined]])("with labels %j, no place shows a label area", (labels) => {
  for (const place of Object.values(places)) {
    renderIn("en", place(labels));
    expect(document.querySelector(".campaign-labels")).toBeNull();
    cleanup();
  }
});
