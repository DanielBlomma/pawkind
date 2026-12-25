import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { area } from "../draft-editor/helpers";
import { approved, bobbyDraft, click, messages, previewTitle, revised } from "./helpers";
import { openTabDraft, tabKey, tabPhotoSha256 } from "./tabDraft";

const t = messages.en.DraftEditor;
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});
afterEach(cleanup);

test("after the approval, Save as draft moves a tab draft to the API with its facts, the edited text and the photo hash", async () => {
  mocks.create.mockResolvedValue({ campaign: revised(2, "Edited") });
  openTabDraft();
  fireEvent.change(area(t.parts.title), { target: { value: "Edited" } });
  expect(previewTitle()).toBe("Edited");
  click(messages.en.NewCampaign.save);
  await waitFor(() => expect(mocks.create).toHaveBeenCalled());
  // One API call: the facts and the text of the tab (the web template) with the edited title.
  const parts = expect.objectContaining({ title: "Edited", story: "Bobby is a dog. Age: 3 years." });
  expect(mocks.create).toHaveBeenCalledWith(approved.shelterId, "en", bobbyDraft.facts, parts, tabPhotoSha256);
  expect(sessionStorage.getItem(tabKey)).toBe("[]");
  expect(location.pathname + location.search).toBe(`/en/shelters/drafts/${bobbyDraft.id}?dashboard=own`);
});
