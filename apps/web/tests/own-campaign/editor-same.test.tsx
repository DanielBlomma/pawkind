import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { approved, bobbyDraft, click, messages, previewTitle, renderOwn } from "./helpers";
import { ready } from "./ready";

const t = messages.en.DraftEditor;
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(cleanup);

test("Preview without a change saves nothing, and the publish sends the loaded revision", async () => {
  mocks.publish.mockResolvedValue({ campaign: { ...bobbyDraft, status: "in_review" } });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await ready();
  click(t.preview);
  await waitFor(() => expect(previewTitle()).toBe(bobbyDraft.revision.parts.title));
  click(t.approve);
  await waitFor(() => expect(mocks.publish).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id, 1));
  expect(mocks.save).not.toHaveBeenCalled();
});
