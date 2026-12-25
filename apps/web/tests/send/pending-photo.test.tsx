import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { keepPhoto } from "../../lib/pendingDraft";
import { readPending } from "../../lib/pendingRecord";
import { approved, bobbyDraft, click, messages } from "../own-campaign/helpers";
import { browserFetch } from "./browserFetch";
import { openPreview } from "./preview";

const { DraftEditor: t, NewCampaign } = messages.en;
const waiting = () => Object.keys(readPending(approved.shelterId).photos);
const photo = { photo: "data:image/jpeg;base64,AAAA", photoSha256: "hash" };
const src = () => screen.getByRole("img").getAttribute("src");
beforeEach(() => {
  sessionStorage.clear();
  keepPhoto(approved.shelterId, bobbyDraft.id, photo);
  keepPhoto(approved.shelterId, "another-draft", photo);
});
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("the photo on its way goes again after a lost answer, with Try again or a reload, and only that photo", async () => {
  browserFetch(503);
  await openPreview();
  await screen.findByText(t.photoUnknown);
  expect(src()).toBe(photo.photo);
  expect(screen.queryByLabelText(NewCampaign.photoLabel)).toBeNull();
  click(t.photoRetry);
  await screen.findByText(t.photoUnknown);
  cleanup();
  const calls = browserFetch();
  await openPreview();
  await waitFor(() => expect(src()).toContain("/photos/p1"));
  const body = calls[0][2] as FormData;
  expect([calls.length, body.get("first"), body.get("photo_sha256")]).toEqual([1, "true", "hash"]);
  expect(waiting()).toEqual(["another-draft"]);
});
