import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn(), start: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, messages, renderOwn, revised } from "../own-campaign/helpers";
import { later } from "../shelter-page/later";
import { slow } from "./slow";

const t = messages.en.DraftEditor;
const open = (found = bobbyDraft) => renderOwn(<OwnDraft id={found.id} found={found} />);
const typeTitle = (value: string) => fireEvent.change(area(t.parts.title), { target: { value } });
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});
afterEach(cleanup);

test("the text typed during a slow save is Saving, and goes to the API after that save", async () => {
  const slowSave = later({ campaign: revised(3, "One") });
  mocks.save.mockReturnValueOnce(slowSave.promise).mockResolvedValueOnce({ campaign: revised(4, "Two") });
  open(revised(2, "Bobby"));
  typeTitle("One");
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1), slow);
  expect(area(t.parts.title).disabled).toBe(false);
  typeTitle("Two");
  slowSave.answer();
  await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(2), slow);
  await screen.findByText(t.saveStatus.saved);
  expect(mocks.save.mock.calls.map(([, id, parts]) => [id, parts.title])).toEqual(["One", "Two"].map((title) => [bobbyDraft.id, title]));
  expect([mocks.push.mock.calls, mocks.publish.mock.calls]).toEqual([[], []]);
});
