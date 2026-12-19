import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { saveNewCampaign } from "../../lib/newCampaignStore";
import { bobby } from "../draft-editor/helpers";
import { renderIn } from "../new-campaign/helpers";
import { approved, bobbyDraft, messages, revised } from "./helpers";

const t = messages.en;
beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

function dashboard(own: (typeof bobbyDraft)[] | null) {
  const props = { dashboard: approved, shelter: { name: "Tails" }, donations: {}, review: approved.review! };
  renderIn("en", <ShelterDashboard {...props} email="a@example.org" own={own} />);
}

test("the dashboard lists the API campaigns with the status in words, not the tab drafts", () => {
  saveNewCampaign(bobby, approved.draftsKey);
  dashboard([{ ...revised(2, "A new leg for Bobby"), id: "bobby-2", status: "in_review" }, bobbyDraft]);
  const cards = screen.getAllByRole("listitem");
  const titles = cards.map((card) => card.querySelector("h3")?.textContent);
  expect(titles).toEqual(["A new leg for Bobby", bobbyDraft.revision.parts.title]);
  expect(cards[0].textContent).toContain(t.Shelter.status.inReview);
  expect(cards[0].querySelector("a")?.textContent).toBe(t.DraftEditor.previewLink);
  expect(cards[1].textContent).toContain(t.Shelter.status.draft);
  const edit = cards[1].querySelector("a");
  expect([edit?.textContent, edit?.getAttribute("href")]).toEqual([t.DraftEditor.editLink, `/en/shelters/drafts/${bobbyDraft.id}?dashboard=own`]);
});

test("without the API, the dashboard shows the campaign error and Try again", () => {
  dashboard(null);
  expect(screen.getByText(t.Shelter.campaignsError).getAttribute("role")).toBe("status");
  expect(screen.getByRole("link", { name: t.Browse.tryAgain }).getAttribute("href")).toBe("/en/shelters");
  expect(screen.queryAllByRole("listitem")).toEqual([]);
});
