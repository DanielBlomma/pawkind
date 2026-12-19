import { vi } from "vitest";

const { mocks, aiParts } = await vi.hoisted(() => import("./mocks"));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start, fetchOwnDraft: mocks.fetch }));

import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { approved, bobbyDraft, click, messages, previewTitle, renderOwn } from "../own-campaign/helpers";

const t = messages.en.DraftEditor;
const saved = { ...bobbyDraft, revision: { ...bobbyDraft.revision, number: 2, parts: aiParts } };
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(cleanup);

test("the AI draft is public only after the preview: Preview saves it, Approve and publish sends that revision", async () => {
  mocks.start.mockResolvedValue({ state: "ai_ready", parts: aiParts });
  mocks.save.mockResolvedValue({ campaign: saved });
  mocks.publish.mockResolvedValue({ campaign: { ...saved, status: "in_review" } });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await screen.findByText(messages.en.AiDraft.ai.title);
  expect(mocks.save).not.toHaveBeenCalled();
  click(t.preview);
  await waitFor(() => expect(previewTitle()).toBe(aiParts.title));
  expect(mocks.save).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id, aiParts);
  expect(mocks.publish).not.toHaveBeenCalled();
  click(t.approve);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/en/shelters"));
  expect(mocks.publish).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id, 2);
});
