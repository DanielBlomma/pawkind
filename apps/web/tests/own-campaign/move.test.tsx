import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { area } from "../draft-editor/helpers";
import { browserFetch } from "../send/browserFetch";
import { approved, bobbyDraft, messages, previewTitle, revised } from "./helpers";
import { openTabDraft, tabKey, tabPhotoSha256 } from "./tabDraft";

const t = messages.en.DraftEditor;
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("after the approval, the automatic save moves a tab draft to the API with its facts, the edited text and the photo hash", async () => {
  mocks.create.mockResolvedValue({ campaign: revised(2, "Edited") });
  const calls = browserFetch();
  openTabDraft();
  fireEvent.change(area(t.parts.title), { target: { value: "Edited" } });
  expect(previewTitle()).toBe("Edited");
  expect(mocks.create).not.toHaveBeenCalled();
  await screen.findByText(t.saveStatus.saved, undefined, { timeout: 3000 });
  // One API call: the facts and the text of the tab (the web template) with the edited title.
  const parts = expect.objectContaining({ title: "Edited", story: "Bobby is a dog. Age: 3 years." });
  const body = { key: expect.any(String), locale: "en", facts: bobbyDraft.facts, parts };
  expect(mocks.create.mock.calls).toEqual([[approved.shelterId, body]]);
  expect(location.pathname).toBe(`/en/shelters/drafts/${bobbyDraft.id}`);
  expect((calls[0][2] as FormData).get("photo_sha256")).toBe(tabPhotoSha256);
  expect(sessionStorage.getItem(tabKey)).toBe("[]");
});
