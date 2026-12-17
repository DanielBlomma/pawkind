import { expect, test } from "vitest";

import { draftOf, locales, milo } from "./helpers";

test("an empty age gives no age text and no age source", () => {
  for (const locale of locales) {
    const story = draftOf({ ...milo, age: "  " }, locale)[1];
    expect(story.sources).not.toContain("age");
    expect(story.text).not.toMatch(/Age|Umur/);
  }
});

test("the text of the shelter stays plain text", () => {
  const need = "{target} <b>x</b> {animalName}";
  expect(draftOf({ ...milo, careNeed: need }, "en")[0].text).toBe(`Help Milo: ${need}`);
});
