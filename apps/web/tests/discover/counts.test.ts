import { expect, test } from "vitest";

import { discoverCounts } from "../../lib/discoverCounts";
import { apiView } from "../api-pages/apiView";

const raised = (amount: number) => ({ ...apiView, campaign: { ...apiView.campaign, raised: amount } });
const shelter = (id: string, place: string | null, campaigns = 0) => ({ id, name: id, place, campaigns });

test("the hero counts a campaign below, at and above its target", () => {
  expect(apiView.campaign.target).toBe(777);
  expect(discoverCounts([raised(111), raised(777), raised(900)], [])?.open).toBe(3);
});

test("the shelter count and the places come from the public list, also a shelter with no campaign", () => {
  const list = [shelter("j", "johor", 2), shelter("k", "kuala-lumpur"), shelter("n", null), shelter("k2", "kuala-lumpur")];
  expect(discoverCounts([apiView], list)).toEqual({ open: 1, shelters: 4, places: ["kuala-lumpur", "johor"] });
});

test("with no answer for one of the two lists, there are no counts", () => {
  expect(discoverCounts(null, [])).toBeNull();
  expect(discoverCounts([], null)).toBeNull();
});
