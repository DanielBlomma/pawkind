// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { noFilters } from "../../lib/campaigns";
import { labelledCampaign } from "../../lib/labelledCampaign";
import { searchCampaigns } from "../../lib/searchCampaigns";
import { item, published, stubApi } from "./publishedApi";

// B-73: the server reads the clock after the API answer, and one time gives the labels of each campaign of a list.
beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const all = ["almostThere", "verifiedNeed", "new"];

test("a campaign that becomes public during the list request gets New", async () => {
  stubApi([item("a"), item("b")], published - 1000, published + 1000);
  const views = await searchCampaigns(noFilters, "en");
  expect(views!.map((view) => view.labels)).toEqual([all, all]);
});

test("each campaign of a list gets its labels from the same time at the 7-day limit", async () => {
  const clock = stubApi([item("a"), item("b"), item("c")], 0, published + 7 * 24 * 60 * 60 * 1000);
  clock.tick = true;
  const views = await searchCampaigns(noFilters, "en");
  expect(views!.map((view) => view.labels)).toEqual([all, all, all]);
});

test("the campaign page gets New when the campaign becomes public during the request", async () => {
  stubApi(item("a"), published - 1000, published + 1000);
  const view = await labelledCampaign("a");
  expect(view !== null && view !== "not-found" && view.labels).toEqual(all);
});
