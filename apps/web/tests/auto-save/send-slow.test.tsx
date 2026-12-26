import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn(), start: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start }));

import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, click, messages, renderOwn, revised } from "../own-campaign/helpers";
import { slow, slowStore } from "./slow";

const t = messages.en.DraftEditor;
beforeEach(() => (sessionStorage.clear(), localStorage.clear(), mocks.push.mockReset()));
afterEach(cleanup);

test("Send just after the last key, with a slow save, sends the saved revision", async () => {
  mocks.save.mockImplementation(() => slowStore().then(() => ({ campaign: revised(3, "Typed") })));
  mocks.publish.mockResolvedValue({ campaign: { ...revised(3, "Typed"), status: "in_review" } });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={revised(2, "Bobby")} />);
  fireEvent.change(area(t.parts.title), { target: { value: "Typed" } });
  click(t.send);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1), slow);
  expect(mocks.publish.mock.calls).toEqual([[expect.any(String), bobbyDraft.id, 3]]);
});
