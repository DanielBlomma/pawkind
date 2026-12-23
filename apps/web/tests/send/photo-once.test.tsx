import { vi } from "vitest";

const copy = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: copy }));

import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { messages } from "../own-campaign/helpers";
import { browserFetch } from "./browserFetch";
import { openPreview } from "./preview";

afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("a second photo during the JPEG copy of the first does not start a second upload", async () => {
  const calls = browserFetch();
  let done: (url: string) => void = () => {};
  copy.mockReturnValue(new Promise<string>((resolve) => (done = resolve)));
  await openPreview();
  const field = screen.getByLabelText(messages.en.NewCampaign.photoLabel);
  const file = new File(["x"], "kiki.png", { type: "image/png" });
  fireEvent.change(field, { target: { files: [file] } });
  fireEvent.change(field, { target: { files: [file] } });
  await act(async () => done("data:image/jpeg;base64,AAAA"));
  await waitFor(() => expect(screen.queryByLabelText(messages.en.NewCampaign.photoLabel)).toBeNull());
  expect(calls.filter(([method]) => method === "POST")).toHaveLength(1);
});
