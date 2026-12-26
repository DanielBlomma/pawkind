import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), save: vi.fn(), start: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start }));

import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, messages, renderOwn } from "../own-campaign/helpers";
import { slow } from "./slow";

afterEach(cleanup);
const t = messages.en.DraftEditor;

test("the shelter changes the AI text back to the template: the API gets it as a new revision", async () => {
  const { parts, ...revision } = bobbyDraft.revision;
  mocks.start.mockResolvedValue({ state: "ai_ready", parts: { ...parts, title: "Help Bobby walk" } });
  mocks.save.mockResolvedValue({ campaign: { ...bobbyDraft, revision: { ...revision, parts, number: 2 } } });
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  await screen.findByText(messages.en.AiDraft.ai.title);
  fireEvent.change(area(t.parts.title), { target: { value: parts.title } });
  await screen.findByText(t.saveStatus.saved, undefined, slow);
  expect(mocks.save.mock.calls).toEqual([[expect.any(String), bobbyDraft.id, parts]]);
});
