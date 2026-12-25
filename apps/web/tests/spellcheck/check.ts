import { expect } from "vitest";

import { field } from "../new-campaign/helpers";

/** B-124: the field has the browser spell check on, in the language of its text. */
export function expectSpellCheck(label: string, lang: string) {
  const element = field(label);
  expect(element.getAttribute("spellcheck")).toBe("true");
  expect(element.getAttribute("lang")).toBe(lang);
}
