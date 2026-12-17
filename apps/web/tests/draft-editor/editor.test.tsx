import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { description } from "../new-campaign/helpers";
import { area, messages, openEditor } from "./helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, each part shows the template text and its source facts", (locale) => {
  const t = messages[locale].DraftEditor;
  openEditor(locale);
  expect(area(t.parts.title).value).toContain("Bobby");
  expect(description(area(t.parts.title))).toContain(t.sourcesTitle);
  expect(description(area(t.parts.need))).toContain("Surgery on a broken leg");
  expect(description(area(t.parts.story))).toContain("3 years");
  for (const name of ["title", "story", "need"] as const) expect(area(t.parts[name]).maxLength).toBe(1000);
});

test.each(["en", "ms"] as const)("in %s, the draft and the photo tips have the label Suggestion", (locale) => {
  const t = messages[locale].DraftEditor;
  openEditor(locale);
  const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
  expect(headings).toEqual([`${t.textTitle} ${t.suggestion}`, `${t.tipsTitle} ${t.suggestion}`]);
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(Object.values(t.tips));
  expect(screen.queryByRole("button", { name: t.approve })).toBeNull();
});
