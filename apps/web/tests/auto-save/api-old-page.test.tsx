import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn(), start: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start }));

import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, messages, renderOwn, revised } from "../own-campaign/helpers";
import { slow } from "./slow";

const t = messages.en.DraftEditor;
const open = (found = bobbyDraft) => renderOwn(<OwnDraft id={found.id} found={found} />);
const typeTitle = (value: string) => fireEvent.change(area(t.parts.title), { target: { value } });
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
});
afterEach(cleanup);

test("a page that the router shows again with the old text shows the newest text of the tab", async () => {
  mocks.save.mockResolvedValue({ campaign: revised(3, "Newest") });
  open(revised(2, "Old"));
  typeTitle("Newest");
  await screen.findByText(t.saveStatus.saved, undefined, slow);
  cleanup();
  open(revised(2, "Old"));
  expect(area(t.parts.title).value).toBe("Newest");
  cleanup();
  open(revised(4, "Of another device"));
  expect(area(t.parts.title).value).toBe("Of another device");
});
