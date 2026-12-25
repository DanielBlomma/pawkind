import { vi } from "vitest";

const { mocks } = await vi.hoisted(() => import("./mocks"));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownCampaignActions", () => ({ saveOwnRevision: mocks.save }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start, fetchOwnDraft: mocks.fetch }));

import { cleanup, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { bobbyDraft, renderOwn } from "../own-campaign/helpers";
import { panelOf, templates } from "./panel";

beforeEach(() => {
  sessionStorage.clear();
  mocks.start.mockResolvedValue({ state: "template", parts: null });
});
afterEach(cleanup);

test("an English campaign on the Malay page gets English suggestions with their language", async () => {
  const saved = { ...bobbyDraft, revision: { ...bobbyDraft.revision, number: 2 } };
  renderOwn(<OwnDraft id={bobbyDraft.id} found={saved} />, "ms");
  const { panel, list } = panelOf("ms");
  await waitFor(() => expect(list()).toEqual([templates.en.warm]));
  expect(panel.getAllByText(templates.en.warm).map((text) => text.lang)).toEqual(["en", "en"]);
  expect(mocks.start).not.toHaveBeenCalled();
});
