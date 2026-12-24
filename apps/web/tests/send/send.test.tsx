import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { approved, bobbyDraft, click, messages } from "../own-campaign/helpers";
import { browserFetch } from "./browserFetch";
import { openPreview } from "./preview";

const t = messages.en;
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

test("Send saves the selected place, then sends; a refused send shows each missing part and stays", async () => {
  const calls = browserFetch();
  mocks.publish.mockResolvedValue({ error: "incomplete", missing: ["story", "photo"] });
  await openPreview();
  fireEvent.change(screen.getByLabelText(t.DraftEditor.placeLabel), { target: { value: "perak" } });
  click(t.DraftEditor.send);
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain(t.OwnCampaign.incomplete);
  const items = [...alert.querySelectorAll("li")].map((item) => item.textContent);
  expect(items).toEqual([t.OwnCampaign.missing.story, t.OwnCampaign.missing.photo]);
  expect(calls).toEqual([["PUT", `/api/shelters/${approved.shelterId}/place`, JSON.stringify({ place: "perak" })]]);
  expect(mocks.publish).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id, 1);
  expect(mocks.push).not.toHaveBeenCalled();
});
