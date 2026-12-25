import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), publish: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create, publishOwnRevision: mocks.publish }));

import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { approved, bobbyDraft, click, messages, revised } from "../own-campaign/helpers";
import { openTabDraft, tabKey } from "../own-campaign/tabDraft";
import { browserFetch } from "./browserFetch";

const t = messages.en;
const photos = `/api/shelters/${approved.shelterId}/campaigns/${bobbyDraft.id}/photos`;
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.create.mockResolvedValue({ campaign: revised(2, "Edited") });
  mocks.publish.mockResolvedValue({ campaign: revised(2, "Edited") });
});
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("the move of a tab draft uploads its photo; the preview shows the photo of the API", async () => {
  const calls = browserFetch();
  openTabDraft();
  click(t.DraftEditor.send);
  await waitFor(() => expect(mocks.publish).toHaveBeenCalled());
  expect(within(screen.getByRole("article")).getByRole("img").getAttribute("src")).toBe(`${photos}/p1`);
  expect(calls.map((call) => call.slice(0, 2))).toEqual([["POST", photos]]);
  expect((calls[0][2] as FormData).get("file")).toBeInstanceOf(Blob);
  expect(screen.queryByLabelText(t.NewCampaign.photoLabel)).toBeNull();
});
