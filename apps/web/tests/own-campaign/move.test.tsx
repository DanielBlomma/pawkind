import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), save: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create, saveOwnRevision: mocks.save }));

import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { area } from "../draft-editor/helpers";
import { approved, bobbyDraft, click, messages, previewTitle, revised } from "./helpers";
import { openTabDraft } from "./tabDraft";

const t = messages.en.DraftEditor;
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});
afterEach(cleanup);

test("after the approval, Preview moves a tab draft to the API with its facts and the edited text", async () => {
  mocks.create.mockResolvedValue({ campaign: bobbyDraft });
  mocks.save.mockResolvedValue({ campaign: revised(2, "Edited") });
  openTabDraft();
  fireEvent.change(area(t.parts.title), { target: { value: "Edited" } });
  click(t.preview);
  await waitFor(() => expect(previewTitle()).toBe("Edited"));
  expect(mocks.create).toHaveBeenCalledWith(approved.shelterId, "en", bobbyDraft.facts);
  // The text of the tab (the web template), with the edited title.
  expect(mocks.save).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id, expect.objectContaining({ title: "Edited" }));
  expect(sessionStorage.getItem(approved.draftsKey)).toBe("[]");
  expect(location.pathname + location.search).toBe(`/en/shelters/drafts/${bobbyDraft.id}?dashboard=own`);
});
