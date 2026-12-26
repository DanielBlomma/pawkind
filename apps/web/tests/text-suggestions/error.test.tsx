import { vi } from "vitest";

const { mocks } = await vi.hoisted(() => import("./mocks"));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownDraftActions", () => ({ startOwnDraft: mocks.start, fetchOwnDraft: mocks.fetch }));

import { cleanup, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { bobbyDraft, renderOwn } from "../own-campaign/helpers";
import { panelOf, templates } from "./panel";

const { warm } = templates.en;
beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test.each([["error", null], ["tooMany", "tooMany"]])("%s: a short note, and the template suggestion works", async (_, answer) => {
  mocks.start.mockResolvedValue(answer);
  renderOwn(<OwnDraft id={bobbyDraft.id} found={bobbyDraft} />);
  const { t, panel, story, list, use } = panelOf("en");
  await waitFor(() => expect(panel.getByText(t.failed)).toBeTruthy());
  expect(list()).toEqual([warm]);
  use(warm);
  expect(story().value).toBe(warm);
});
