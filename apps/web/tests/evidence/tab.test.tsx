import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), push: vi.fn() }));
vi.unmock("../../lib/ownEvidence");
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ createOwnCampaign: mocks.create }));

import { screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";

import { bobbyDraft, click, messages } from "../own-campaign/helpers";
import { openTabDraft } from "../own-campaign/tabDraft";
import { evidenceField, resetEvidence, selectEvidence, textsOf } from "./editor";
import { evidenceApi, file } from "./evidenceApi";

resetEvidence();
beforeEach(() => mocks.create.mockReset());
const t = textsOf("en").evidence;

test("a draft of the waiting time shows the field at once, and a file first makes the campaign in the API", async () => {
  mocks.create.mockResolvedValue({ campaign: bobbyDraft });
  const api = evidenceApi();
  openTabDraft();
  expect(evidenceField()).toBeTruthy();
  expect(mocks.create).not.toHaveBeenCalled();
  await selectEvidence(file());
  await screen.findByText(t.saved);
  expect([mocks.create.mock.calls.length, api.sent.length]).toEqual([1, 1]);
  expect(location.pathname).toBe(`/en/shelters/drafts/${bobbyDraft.id}`);
});

test("when the API does not make the campaign, the file is not saved, and Try again does both", async () => {
  mocks.create.mockResolvedValueOnce({ error: "unavailable" }).mockResolvedValue({ campaign: bobbyDraft });
  const api = evidenceApi();
  openTabDraft();
  await selectEvidence(file());
  await screen.findByText(t.unknown);
  expect([api.sent.length, evidenceField()?.disabled]).toEqual([0, false]);
  click(messages.en.DraftEditor.photoRetry);
  await screen.findByText(t.saved);
  expect(api.sent).toHaveLength(1);
});
