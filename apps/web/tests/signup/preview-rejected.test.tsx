import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { messages, openPreview } from "./openPreview";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

/** B-65 (#2662): a rejected shelter sees its rejected status in the preview, and no text about a review. */
test.each(["en", "ms"] as const)("in %s, the preview of a rejected shelter shows the rejected status", (locale) => {
  const { DraftEditor: t, Shelter: s } = messages[locale];
  openPreview(locale, { shelter_status: "rejected", shelter_reason: "No number.", shelter_place: null });
  expect(screen.queryByRole("button", { name: t.approve })).toBeNull();
  const alert = screen.getByRole("alert").textContent;
  expect(alert).toContain(s.rejected);
  expect(alert).toContain(s.rejectedText);
  expect(alert).toContain("No number.");
  for (const text of [s.waiting, s.waitingText, t.previewIntroWaiting, t.publishAfterApproval]) {
    expect(document.body.textContent).not.toContain(text);
  }
});
