import { cleanup } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { api, renderDiscover } from "../discover/page";
import { view } from "../extra-help/views";

// B-73: after both API answers, one time gives the labels of the list and of the featured campaign. Thus a card and
// the featured campaign of the same campaign show the same labels, also at the 7-day limit.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const published = Date.parse("2026-12-14T12:00:00Z");
const limit = published + 7 * 24 * 60 * 60 * 1000;
const campaign = { ...view("a"), campaign: { ...view("a").campaign, published_at: new Date(published).toISOString() } };
const labels = (selector: string) => [...document.querySelectorAll(`${selector} .campaign-labels > li`)].map((li) => li.textContent);

test("a campaign that became public during the requests shows New on the card and in the featured section", async () => {
  let clock = published - 1000;
  vi.spyOn(Date, "now").mockImplementation(() => clock++);
  api.list.mockImplementation(async () => [campaign]);
  api.campaign.mockImplementation(async () => {
    clock = limit;
    return campaign;
  });
  await renderDiscover("en");
  expect(labels(".browse-list > li")).toEqual(["Verified need", "New"]);
  expect(labels(".discover-featured")).toEqual(["Verified need", "New"]);
});
