import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { bobbyDraft, click, messages, previewTitle, renderOwn, revised } from "./helpers";
import { ready } from "./ready";

const t = messages.en.DraftEditor;
const own = messages.en.OwnCampaign;
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(cleanup);

test("a newer revision at the publish: a message, the newest text, and a second push sends the newest", async () => {
  mocks.publish.mockResolvedValueOnce({ error: "stale", campaign: revised(3, "Newer title") });
  mocks.publish.mockResolvedValueOnce({ campaign: { ...revised(3, "Newer title"), status: "in_review" } });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await ready();
  click(t.preview);
  await waitFor(() => expect(screen.getByRole("article")).toBeTruthy());
  click(t.approve);
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe(own.stale));
  expect(previewTitle()).toBe("Newer title");
  expect(mocks.push).not.toHaveBeenCalled();
  click(t.approve);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/en/shelters"));
  expect(mocks.publish).toHaveBeenLastCalledWith(expect.any(String), bobbyDraft.id, 3);
});
