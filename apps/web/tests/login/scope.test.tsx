import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DashboardProvider } from "../../components/DashboardContext";
import { NewCampaignCards } from "../../components/NewCampaignCards";
import { demoDashboard, ownDashboard, type Dashboard } from "../../lib/dashboardScope";
import { newCampaignsKey, saveNewCampaign } from "../../lib/newCampaignStore";
import { photoUrl, renderIn } from "../new-campaign/helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

const draft = { animalName: "Bobby", species: "dog", age: "", careNeed: "Food", target: 50, evidenceName: "a.pdf", photo: photoUrl } as const;

function cards(dashboard: Dashboard) {
  renderIn("en", <DashboardProvider value={dashboard}><ul><NewCampaignCards /></ul></DashboardProvider>);
  const links = Array.from(document.querySelectorAll("li a"), (link) => link.getAttribute("href"));
  cleanup();
  return links;
}

const approved = { shelter_status: "approved", shelter_reason: null, shelter_place: null } as const;

test("the demo keeps its drafts under the old key, and a member does not see them", () => {
  expect(demoDashboard.draftsKey).toBe(newCampaignsKey);
  const saved = saveNewCampaign(draft, demoDashboard.draftsKey);
  expect(cards(demoDashboard)).toEqual([`/en/shelters/drafts/${saved.id}`]);
  expect(cards(ownDashboard("selangor-stray-care", approved))).toEqual([]);
  expect(cards(ownDashboard("paws-haven-kl", approved))).toEqual([]);
});

test("a draft of a member shows only on the dashboard of its shelter, with the link of that dashboard", () => {
  const own = ownDashboard("selangor-stray-care", approved);
  const saved = saveNewCampaign(draft, own.draftsKey);
  expect(cards(own)).toEqual([`/en/shelters/drafts/${saved.id}?dashboard=own`]);
  expect(cards(ownDashboard("island-animal-rescue", approved))).toEqual([]);
  expect(cards(demoDashboard)).toEqual([]);
});
