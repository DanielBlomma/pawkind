import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), publish: vi.fn(), start: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start }));

import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, messages, renderOwn } from "../own-campaign/helpers";
import { slow } from "./slow";

const t = messages.en.DraftEditor;
const ai = { title: "Help Bobby walk", story: "Bobby is a dog.", need: "Surgery" };
const open = () => renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
beforeEach(() => {
  sessionStorage.clear();
  Object.values(mocks).forEach((mock) => mock.mockReset());
  mocks.start.mockResolvedValue({ state: "ai_ready", parts: ai });
});
afterEach(cleanup);

test("after a failed save and a reload, the AI text does not replace the text of the shelter", async () => {
  mocks.save.mockResolvedValue({ error: "unavailable" });
  open();
  await screen.findByText(messages.en.AiDraft.ai.title);
  fireEvent.change(area(t.parts.title), { target: { value: "My own title" } });
  await screen.findByText(t.saveStatus.failed, undefined, slow);
  cleanup();
  open();
  await waitFor(() => expect(area(t.parts.title).disabled).toBe(false));
  expect(area(t.parts.title).value).toBe("My own title");
  expect(screen.queryByText(messages.en.AiDraft.ai.title)).toBeNull();
});
