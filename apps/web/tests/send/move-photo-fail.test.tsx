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

test("a failed upload keeps the API draft, sends nothing and shows the photo field and an error", async () => {
  browserFetch(500);
  openTabDraft();
  click(t.DraftEditor.send);
  const field = await screen.findByLabelText(t.NewCampaign.photoLabel);
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByText(t.DraftEditor.photoUploadError)).toBeTruthy();
  expect(screen.queryByRole("img")).toBeNull();
  expect(mocks.publish).not.toHaveBeenCalled();
  expect(sessionStorage.getItem(tabKey)).toBe("[]");
});
