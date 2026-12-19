import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { OwnDraft } from "../../components/draftEditor/OwnDraft";
import { bobbyDraft, messages, renderOwn } from "./helpers";

const t = messages.en;
afterEach(cleanup);

test("a campaign in review shows its preview and the status in words, with no text field", () => {
  renderOwn(<OwnDraft id={bobbyDraft.id} found={{ ...bobbyDraft, status: "in_review" }} />);
  expect(screen.getByRole("status").textContent).toContain(t.Shelter.status.inReview);
  expect(screen.getByRole("article").textContent).toContain(bobbyDraft.revision.parts.story);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button", { name: t.DraftEditor.approve })).toBeNull();
});

test("an unknown campaign shows the not-found text of the own shelter", () => {
  renderOwn(<OwnDraft id="nobody" found="not-found" />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(t.DraftEditor.notFoundTitle);
  expect(screen.getByText(t.OwnCampaign.notFoundText)).toBeTruthy();
});

test("without the API, the page shows the load error and Try again on the same campaign", () => {
  renderOwn(<OwnDraft id="bobby-4d5e6f" found={null} />);
  expect(screen.getByRole("status").textContent).toBe(t.OwnCampaign.loadError);
  const again = screen.getByRole("link", { name: t.Browse.tryAgain });
  expect(again.getAttribute("href")).toBe("/en/shelters/drafts/bobby-4d5e6f?dashboard=own");
});
