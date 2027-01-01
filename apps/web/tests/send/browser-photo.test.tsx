import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { ownDraftsKey, parseNewCampaigns } from "../../lib/newCampaignStore";
import { slow } from "../auto-save/slow";
import { area, messages, openEditor, photoUrl } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";
import { openPreview } from "../signup/openPreview";
import { browserFetch } from "./browserFetch";

const t = messages.en.DraftEditor;
beforeEach(() => (localStorage.clear(), sessionStorage.clear()));
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

const waiting = { shelter_status: "waiting_for_review", shelter_reason: null, shelter_place: null } as const;
const tabDrafts = () => parseNewCampaigns(sessionStorage.getItem(ownDraftsKey("happy-tails-3f9a1c")));

/** The draft page of an approved shelter uploads the photo (move-photo.test.tsx). These two keep it in the browser. */
test.each([
  ["the demo shelter", () => openEditor("en"), demoCampaigns],
  ["a shelter that waits for review", () => openPreview("en", waiting), tabDrafts],
])("%s keeps the photo in the browser, also after a save", async (_, open, drafts) => {
  const calls = browserFetch();
  open();
  fireEvent.change(area(t.parts.story), { target: { value: "Bobby likes walks." } });
  await screen.findByText(t.saveStatus.saved, undefined, slow);
  expect(drafts()).toMatchObject([{ photo: photoUrl, parts: { story: "Bobby likes walks." } }]);
  expect(screen.getByRole("article").querySelector("img")?.getAttribute("src")).toBe(photoUrl);
  expect(calls).toEqual([]);
});
