import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: async () => "data:image/jpeg;base64,AAAA" }));

import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { approved, bobbyDraft, messages } from "../own-campaign/helpers";
import { browserFetch } from "./browserFetch";
import { openPreview } from "./preview";

const t = messages.en;
const photos = `/api/shelters/${approved.shelterId}/campaigns/${bobbyDraft.id}/photos`;
afterEach(() => (cleanup(), vi.unstubAllGlobals()));
const select = (file: File) => fireEvent.change(screen.getByLabelText(t.NewCampaign.photoLabel), { target: { files: [file] } });

test("a campaign without a photo: the field uploads the photo, and the preview shows it", async () => {
  const calls = browserFetch();
  await openPreview();
  select(new File(["x"], "kiki.png", { type: "image/png" }));
  await waitFor(() => expect(within(screen.getByRole("article")).getByRole("img").getAttribute("src")).toBe(`${photos}/p1`));
  expect(calls.map((call) => call.slice(0, 2))).toEqual([["POST", photos]]);
  expect(screen.queryByLabelText(t.NewCampaign.photoLabel)).toBeNull();
});

test("a file that is not a photo goes nowhere and gives an error", async () => {
  const calls = browserFetch();
  await openPreview();
  select(new File(["x"], "estimate.pdf", { type: "application/pdf" }));
  expect(await screen.findByText(t.NewCampaign.errors.photoType)).toBeTruthy();
  expect(calls).toEqual([]);
});
