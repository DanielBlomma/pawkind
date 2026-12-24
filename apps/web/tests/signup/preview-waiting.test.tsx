import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { messages, openPreview } from "./openPreview";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

/** B-62 and B-64 (#3076): a waiting shelter sees why it cannot publish yet, and has no Approve and publish. */
test.each(["en", "ms"] as const)("in %s, the preview of a waiting shelter shows the waiting status", (locale) => {
  const { DraftEditor: t, Shelter: s } = messages[locale];
  openPreview(locale, { shelter_status: "waiting_for_review", shelter_reason: null, shelter_place: null });
  expect(screen.queryByRole("button", { name: t.approve })).toBeNull();
  expect(screen.getByRole("status").textContent).toContain(s.waiting);
  expect(screen.getByText(t.previewIntroWaiting)).toBeTruthy();
  expect(screen.getByRole("button", { name: t.backToEdit })).toBeTruthy();
});
