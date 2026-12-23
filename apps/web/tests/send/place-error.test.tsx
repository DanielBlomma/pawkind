import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { click, messages } from "../own-campaign/helpers";
import { browserFetch } from "./browserFetch";
import { openPreview } from "./preview";

const t = messages.en;
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("a failed place save sends nothing", async () => {
  browserFetch(201, 503);
  await openPreview();
  fireEvent.change(screen.getByLabelText(t.DraftEditor.placeLabel), { target: { value: "sabah" } });
  click(t.DraftEditor.send);
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(t.OwnCampaign.unavailable));
  expect(mocks.publish).not.toHaveBeenCalled();
});
