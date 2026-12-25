import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { messages, openPreview } from "./openPreview";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

/** B-62 and B-64 (#3076): a waiting shelter sees why it cannot publish yet, and has no send button. */
test.each(["en", "ms"] as const)("in %s, the editor of a waiting shelter shows the waiting status", (locale) => {
  const { DraftEditor: t, Shelter: s } = messages[locale];
  openPreview(locale, { shelter_status: "waiting_for_review", shelter_reason: null, shelter_place: null });
  expect(screen.queryByRole("button", { name: t.send })).toBeNull();
  expect(screen.getAllByRole("status").map((status) => status.textContent).join()).toContain(s.waiting);
  expect(screen.getByText(t.previewIntroWaiting)).toBeTruthy();
  expect(screen.queryAllByRole("button").map((button) => button.textContent)).toEqual([messages[locale].TextSuggestions.use]);
  expect(screen.getByRole("link", { name: t.backToDashboard })).toBeTruthy();
});
