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
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.create.mockResolvedValue({ campaign: bobbyDraft });
  mocks.publish.mockResolvedValue({ error: "incomplete", missing: ["photo"] });
});
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("an upload with no sure answer keeps the API draft, and the shelter can only send the same photo again", async () => {
  browserFetch(500);
  openTabDraft();
  click(t.DraftEditor.send);
  await screen.findByText(t.DraftEditor.photoUnknown);
  expect(screen.queryByLabelText(t.NewCampaign.photoLabel)).toBeNull();
  await screen.findByText(t.OwnCampaign.missing.photo);
  expect(mocks.push).not.toHaveBeenCalled();
  expect(sessionStorage.getItem(tabKey)).toBe("[]");
  const calls = browserFetch();
  click(t.DraftEditor.photoRetry);
  await waitFor(() => expect(screen.getByRole("img").getAttribute("src")).toContain("/photos/p1"));
  expect(calls).toHaveLength(1);
});
