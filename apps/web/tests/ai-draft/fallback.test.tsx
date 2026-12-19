import { vi } from "vitest";

const { mocks } = await vi.hoisted(() => import("./mocks"));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save, publishOwnRevision: mocks.publish }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start, fetchOwnDraft: mocks.fetch }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { area } from "../draft-editor/helpers";
import { bobbyDraft, messages, renderOwn, revised } from "../own-campaign/helpers";

const t = messages.en.DraftEditor;
const ai = messages.en.AiDraft;
beforeEach(() => Object.values(mocks).forEach((mock) => mock.mockReset()));
afterEach(cleanup);

test.each([
  ["template", { state: "template", parts: null }, ai.template.title],
  ["no answer", null, ai.error.title],
])("%s: the editor shows the template draft with the facts, and the shelter can edit", async (_, answer, title) => {
  mocks.start.mockResolvedValue(answer);
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  expect(await screen.findByText(title)).toBeTruthy();
  expect(area(t.parts.title).value).toBe(bobbyDraft.revision.parts.title);
  expect(area(t.parts.title).disabled).toBe(false);
  expect(screen.getAllByText(bobbyDraft.facts.care_need).length).toBeGreaterThan(0);
  expect(mocks.fetch).not.toHaveBeenCalled();
});

test("a saved revision shows the text of the shelter, with no label and no AI call", () => {
  renderOwn(<OwnDraft id={bobbyDraft.id} found={revised(2, "My own title")} />);
  expect(area(t.parts.title).value).toBe("My own title");
  expect(screen.queryByText(ai.template.title)).toBeNull();
  expect(screen.queryByText(ai.ai.title)).toBeNull();
  expect(mocks.start).not.toHaveBeenCalled();
});
