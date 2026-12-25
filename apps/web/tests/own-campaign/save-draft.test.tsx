import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: async () => ({ state: "template", parts: null }) }));

import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, click, messages, renderOwn, revised } from "./helpers";
import { ready } from "./ready";

const t = messages.en.DraftEditor;
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(cleanup);

test("Save as draft of an API draft saves a new revision, sends nothing and opens the dashboard", async () => {
  mocks.save.mockResolvedValue({ campaign: revised(2, "Typed") });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await ready();
  fireEvent.change(area(t.parts.title), { target: { value: "Typed" } });
  click(messages.en.NewCampaign.save);
  await waitFor(() => expect(mocks.push.mock.calls).toEqual([["/en/shelters"]]));
  expect(mocks.save).toHaveBeenCalledTimes(1);
  expect(mocks.publish).not.toHaveBeenCalled();
});
