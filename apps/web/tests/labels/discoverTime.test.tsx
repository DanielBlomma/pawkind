import { cleanup } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { api, renderDiscover } from "../discover/page";
import { view } from "../extra-help/views";

// B-73: Discover reads the clock after the API answer, so a campaign that becomes public during the request shows New,
// and each card gets its labels from the same time, also at the 7-day limit.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const published = Date.parse("2026-12-14T12:00:00Z");
const limit = published + 7 * 24 * 60 * 60 * 1000;
const campaign = (id: string) => {
  const base = view(id);
  return { ...base, campaign: { ...base.campaign, published_at: new Date(published).toISOString() } };
};
const labels = () => [...document.querySelectorAll(".browse-list > li")].map((card) =>
  [...card.querySelectorAll(".campaign-labels > li")].map((li) => li.textContent));

test("the cards get New from one time after the API answer", async () => {
  const list = [campaign("a"), campaign("b")];
  let clock = published - 1000;
  vi.spyOn(Date, "now").mockImplementation(() => clock++);
  api.list.mockImplementation(async () => {
    clock = limit;
    return list;
  });
  await renderDiscover("en");
  expect(labels()).toEqual([["Verified need", "New"], ["Verified need", "New"]]);
});
