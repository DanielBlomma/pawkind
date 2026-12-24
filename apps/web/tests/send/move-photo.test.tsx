import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { approved, bobbyDraft, click, messages, revised } from "../own-campaign/helpers";
import { openTabDraft } from "../own-campaign/tabDraft";
import { browserFetch } from "./browserFetch";

const t = messages.en;
const photos = `/api/shelters/${approved.shelterId}/campaigns/${bobbyDraft.id}/photos`;
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.create.mockResolvedValue({ campaign: revised(2, "Edited") });
});
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("the move of a tab draft uploads its photo; the preview shows the photo of the API", async () => {
  const calls = browserFetch();
  openTabDraft();
  click(t.DraftEditor.preview);
  expect(within(await screen.findByRole("article")).getByRole("img").getAttribute("src")).toBe(`${photos}/p1`);
  expect(calls.map((call) => call.slice(0, 2))).toEqual([["POST", photos]]);
  expect((calls[0][2] as FormData).get("file")).toBeInstanceOf(Blob);
  expect(screen.queryByLabelText(t.NewCampaign.photoLabel)).toBeNull();
});

test("a failed upload keeps the API draft and shows the photo field and an error", async () => {
  browserFetch(500);
  openTabDraft();
  click(t.DraftEditor.preview);
  const field = await screen.findByLabelText(t.NewCampaign.photoLabel);
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByText(t.DraftEditor.photoUploadError)).toBeTruthy();
  expect(screen.queryByRole("img")).toBeNull();
  expect(sessionStorage.getItem(approved.draftsKey)).toBe("[]");
});
