import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { approved, bobbyDraft, click, messages, previewTitle, renderOwn, revised } from "./helpers";
import { ready } from "./ready";

const t = messages.en.DraftEditor;
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(cleanup);

test("Preview saves the changed text as a new revision, and Approve and publish sends that revision", async () => {
  mocks.save.mockResolvedValue({ campaign: revised(2, "A new leg for Bobby") });
  mocks.publish.mockResolvedValue({ campaign: { ...revised(2, "A new leg for Bobby"), status: "in_review" } });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await ready();
  expect(area(t.parts.title).value).toBe(bobbyDraft.revision.parts.title);
  fireEvent.change(area(t.parts.title), { target: { value: "  A new leg for Bobby " } });
  click(t.preview);
  await waitFor(() => expect(previewTitle()).toBe("A new leg for Bobby"));
  const parts = { ...bobbyDraft.revision.parts, title: "A new leg for Bobby" };
  expect(mocks.save).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id, parts);
  click(t.approve);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/en/shelters"));
  expect(mocks.publish).toHaveBeenCalledWith(approved.shelterId, bobbyDraft.id, 2);
});
