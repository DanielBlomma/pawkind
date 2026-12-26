import { vi } from "vitest";

const { mocks } = await vi.hoisted(() => import("./mocks"));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start, fetchOwnDraft: mocks.fetch }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { area, messages, openEditor } from "../draft-editor/helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the demo tab draft has the template label and calls no model", (locale) => {
  const { AiDraft: ai, DraftEditor: t } = messages[locale];
  openEditor(locale);
  expect(screen.getAllByRole("status")[0].textContent).toBe(`${ai.template.title}${ai.template.text}`);
  expect(area(t.parts.title).value).toContain("Bobby");
  expect(mocks.start).not.toHaveBeenCalled();
  expect(mocks.fetch).not.toHaveBeenCalled();
});
