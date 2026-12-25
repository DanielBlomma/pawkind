import { vi } from "vitest";

const { mocks } = await vi.hoisted(() => import("./mocks"));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start, fetchOwnDraft: mocks.fetch }));

import { cleanup, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { bobbyDraft, renderOwn } from "../own-campaign/helpers";
import { panelOf, paused, templates } from "./panel";

const { warm, standard } = templates.en;
const parts = { ...bobbyDraft.revision.parts, story: warm };
const own = "Bobby came to us in the rain.";
const open = () => renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.save.mockImplementation(async (_shelter, _id, saved) => ({
    campaign: { ...bobbyDraft, revision: { ...bobbyDraft.revision, number: 2, parts: saved } },
  }));
});
afterEach(cleanup);

test("the panel waits for the AI draft, then offers it after the shelter types; the push saves it, and one job starts", async () => {
  mocks.start.mockResolvedValue({ state: "in_progress", parts: null });
  mocks.fetch.mockResolvedValue({ state: "ai_ready", parts });
  open();
  const { t, panel, story, type, list, use } = panelOf("en");
  await waitFor(() => expect(panel.getByText(t.waiting)).toBeTruthy());
  expect(list()).toEqual([]);
  await waitFor(() => expect(story().value).toBe(warm), { timeout: 4000 });
  expect(panel.queryByText(t.waiting)).toBeNull();

  type(own);
  await waitFor(() => expect(list()).toEqual([warm, standard]), paused);
  expect(panel.getAllByText(t.ai)).toHaveLength(1);
  await waitFor(() => expect(mocks.save.mock.lastCall?.[2].story).toBe(own), paused);
  use(warm);
  await waitFor(() => expect(mocks.save.mock.lastCall?.[2].story).toBe(warm), paused);
  expect([mocks.start.mock.calls.length, mocks.fetch.mock.calls.length]).toEqual([1, 1]);
});
