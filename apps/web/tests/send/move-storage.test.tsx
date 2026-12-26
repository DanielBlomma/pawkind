import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), publish: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create, publishOwnRevision: mocks.publish }));

import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { bobbyDraft, click, messages } from "../own-campaign/helpers";
import { openTabDraft, tabKey } from "../own-campaign/tabDraft";
import { browserFetch } from "./browserFetch";

const t = messages.en;
beforeEach(() => sessionStorage.clear());
afterEach(() => (cleanup(), vi.unstubAllGlobals(), vi.restoreAllMocks()));

test("when the tab cannot keep the photo of a move, the draft stays in the tab, and the retry moves the same draft", async () => {
  mocks.create.mockResolvedValue({ campaign: bobbyDraft });
  mocks.publish.mockResolvedValue({ campaign: { ...bobbyDraft, status: "in_review" } });
  const calls = browserFetch();
  openTabDraft();
  const before = sessionStorage.getItem(tabKey);
  const original = Storage.prototype.setItem;
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
    if (key.startsWith("pawkind-pending")) throw new DOMException("full", "QuotaExceededError");
    original.call(this, key, value);
  });
  click(t.DraftEditor.send);
  await screen.findByText(t.OwnCampaign.unavailable);
  expect([sessionStorage.getItem(tabKey), calls, mocks.publish.mock.calls]).toEqual([before, [], []]);
  setItem.mockRestore();
  click(t.DraftEditor.send);
  await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  expect([sessionStorage.getItem(tabKey), calls.length]).toEqual(["[]", 1]);
  expect(mocks.create.mock.calls[1]).toEqual(mocks.create.mock.calls[0]);
});
