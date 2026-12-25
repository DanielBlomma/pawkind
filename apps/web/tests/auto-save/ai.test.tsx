import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn(), start: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start }));

import { act, cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { bobbyDraft, click, messages, renderOwn, revised } from "../own-campaign/helpers";

const t = messages.en.DraftEditor;
const ai = { title: "Help Bobby walk", story: "Bobby is a dog.", need: "Surgery" };
const open = () => renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.start.mockResolvedValue({ state: "ai_ready", parts: ai });
});
afterEach(cleanup);

test("the AI text is not saved before the shelter changes or sends it", async () => {
  mocks.save.mockResolvedValue({ campaign: revised(2, "Help Bobby walk") });
  mocks.publish.mockResolvedValue({ campaign: revised(2, "Help Bobby walk") });
  open();
  await screen.findByText(messages.en.AiDraft.ai.title);
  await act(() => new Promise((done) => setTimeout(done, 1300)));
  expect(mocks.save).not.toHaveBeenCalled();
  click(t.send);
  await waitFor(() => expect(mocks.publish).toHaveBeenCalledWith(expect.any(String), bobbyDraft.id, 2));
  expect(mocks.save.mock.calls[0][2]).toEqual(ai);
});
