import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { keepPhoto } from "../../lib/pendingDraft";
import { readPending } from "../../lib/pendingRecord";
import { approved, bobbyDraft, messages } from "../own-campaign/helpers";
import { browserFetch } from "./browserFetch";
import { openPreview } from "./preview";

const { NewCampaign } = messages.en;
const waiting = () => Object.keys(readPending(approved.shelterId).photos);
const photo = { photo: "data:image/jpeg;base64,AAAA", photoSha256: "hash" };
const src = () => screen.getByRole("img").getAttribute("src");
beforeEach(() => {
  sessionStorage.clear();
  keepPhoto(approved.shelterId, bobbyDraft.id, photo);
  keepPhoto(approved.shelterId, "another-draft", photo);
});
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("a photo that the API refuses leaves the tab, and the shelter selects another photo", async () => {
  browserFetch(415);
  await openPreview();
  expect((await screen.findByLabelText(NewCampaign.photoLabel)).getAttribute("aria-invalid")).toBe("true");
  expect([screen.queryByRole("img"), waiting()]).toEqual([null, ["another-draft"]]);
});

test("a photo that the API has already does not go again", async () => {
  const calls = browserFetch();
  await openPreview("/api/photo");
  expect([src(), calls, waiting()]).toEqual(["/api/photo", [], ["another-draft"]]);
});
