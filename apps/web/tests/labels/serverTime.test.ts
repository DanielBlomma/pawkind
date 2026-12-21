// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { fetchCampaign, fetchCampaigns } from "../../lib/campaignApi";
import { noFilters } from "../../lib/campaigns";
import { stubFetch } from "../campaign-api/fetchStub";

// B-73: the server gives the labels from one time for the full list, so two campaigns with the same data get the same
// labels, also when the clock passes the 7-day limit during the map.
beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const published = Date.parse("2026-12-14T12:00:00Z");
const limit = published + 7 * 24 * 60 * 60 * 1000;
const animal = { id: "a1", name: "Zed", species: "dog", image: "/demo/dog.svg" };
const shelter = { id: "s1", name: "Test Shelter", location: "johor" };
const item = (id: string) => ({
  id, verified: true, raised: 80, target: 100, needs_extra_help: false,
  published_at: new Date(published).toISOString(), animal, shelter,
});

test("each campaign of a list gets its labels from the same time", async () => {
  let clock = limit;
  vi.spyOn(Date, "now").mockImplementation(() => clock++);
  stubFetch(200, [item("a"), item("b"), item("c")]);
  const views = await fetchCampaigns(noFilters, "en");
  expect(views!.map((view) => view.labels)).toEqual(Array(3).fill(["almostThere", "verifiedNeed", "new"]));
});

test("the campaign page gets its labels from the server time", async () => {
  vi.spyOn(Date, "now").mockReturnValue(limit + 1);
  stubFetch(200, item("a"));
  const view = await fetchCampaign("a");
  expect(view !== null && view !== "not-found" && view.labels).toEqual(["almostThere", "verifiedNeed"]);
});
