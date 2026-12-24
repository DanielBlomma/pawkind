import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { approved, click, messages } from "../own-campaign/helpers";
import { browserFetch } from "./browserFetch";
import { openPreview } from "./preview";

const t = messages.en.DraftEditor;
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("after a saved place, the field closes and a second Send does not save the place again", async () => {
  const calls = browserFetch();
  mocks.publish.mockResolvedValue({ error: "incomplete", missing: ["story"] });
  await openPreview("/api/photo");
  fireEvent.change(screen.getByLabelText(t.placeLabel), { target: { value: "perak" } });
  click(t.send);
  await screen.findByRole("alert");
  expect(screen.queryByLabelText(t.placeLabel)).toBeNull();
  click(t.send);
  await waitFor(() => expect(mocks.publish).toHaveBeenCalledTimes(2));
  expect(calls.filter(([method]) => method === "PUT").map(([, url]) => url)).toEqual([
    `/api/shelters/${approved.shelterId}/place`,
  ]);
});
