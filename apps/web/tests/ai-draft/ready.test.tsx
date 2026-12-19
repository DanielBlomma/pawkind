import { vi } from "vitest";

const { mocks, aiParts } = await vi.hoisted(() => import("./mocks"));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start, fetchOwnDraft: mocks.fetch }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { approved, bobbyDraft, messages, renderOwn } from "../own-campaign/helpers";

const t = messages.en.DraftEditor;
const ai = messages.en.AiDraft;
const button = () => screen.getByRole<HTMLButtonElement>("button", { name: t.preview });
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(cleanup);

test("the fields wait while the AI draft is in progress, then show the AI draft with its label", async () => {
  mocks.start.mockResolvedValue({ state: "in_progress", parts: null });
  mocks.fetch.mockResolvedValue({ state: "ai_ready", parts: aiParts });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await screen.findByText(ai.waiting.title);
  expect([area(t.parts.title).disabled, button().disabled]).toEqual([true, true]);
  await screen.findByText(ai.ai.title, undefined, { timeout: 4000 });
  expect(mocks.start).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id);
  expect(mocks.fetch).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id);
  expect(area(t.parts.story).value).toBe(aiParts.story);
  expect([area(t.parts.title).disabled, button().disabled]).toEqual([false, false]);
  expect(screen.queryByRole("button", { name: t.approve })).toBeNull();
});
