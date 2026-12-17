import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { description } from "../new-campaign/helpers";
import { area, bobby, messages, openEditor } from "./helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, an empty part gives an error and no preview", (locale) => {
  const t = messages[locale].DraftEditor;
  openEditor(locale);
  fireEvent.change(area(t.parts.story), { target: { value: "  " } });
  fireEvent.click(screen.getByRole("button", { name: t.preview }));
  expect(screen.getByRole("alert").textContent).toContain(t.errors.required.story);
  expect(description(area(t.parts.story))).toContain(t.errors.required.story);
  expect(area(t.parts.story).getAttribute("aria-invalid")).toBe("true");
  expect(screen.queryByRole("button", { name: t.approve })).toBeNull();
});

test.each(["en", "ms"] as const)("in %s, a template text above 1,000 characters gives an error and stays", (locale) => {
  const t = messages[locale].DraftEditor;
  openEditor(locale, { ...bobby, careNeed: "x".repeat(1000) });
  const before = area(t.parts.title).value;
  expect(before.length).toBeGreaterThan(1000);
  fireEvent.click(screen.getByRole("button", { name: t.preview }));
  const error = t.errors.tooLong.title.replace("{max, number}", "1,000");
  expect(description(area(t.parts.title))).toContain(error);
  expect(area(t.parts.title).value).toBe(before);
  expect(screen.queryByRole("button", { name: t.approve })).toBeNull();
});
