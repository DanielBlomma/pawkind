import { beforeEach, expect, test } from "vitest";

import { ownDraftsKey, parseNewCampaigns } from "../../lib/newCampaignStore";
import { saveNewCampaign } from "../../lib/saveNewCampaign";
import { photoUrl } from "./helpers";

beforeEach(() => sessionStorage.clear());

const draft = { animalName: "Bobby", species: "dog" as const, age: "", careNeed: "Surgery", target: 500, evidenceName: "a.pdf", photo: photoUrl };

const newCampaignsKey = ownDraftsKey("happy-tails-1a2b3c");

test("a saved tab draft of an own shelter is first in the list of its tab key", () => {
  const first = saveNewCampaign(draft, newCampaignsKey);
  const second = saveNewCampaign({ ...draft, animalName: "Comel", species: "cat" }, newCampaignsKey);
  const ids = parseNewCampaigns(sessionStorage.getItem(newCampaignsKey)).map((item) => item.id);
  expect(ids).toEqual([second.id, first.id]);
});

test("a stored campaign from before B-77 keeps the species other, and a rabbit is not a campaign", () => {
  const old = { ...draft, id: "old", species: "other" };
  expect(parseNewCampaigns(JSON.stringify([old, { ...old, id: "r", species: "rabbit" }]))).toEqual([old]);
});

test("text that is not a campaign list gives no campaigns", () => {
  expect(parseNewCampaigns("{")).toEqual([]);
  expect(parseNewCampaigns('{"a":1}')).toEqual([]);
  expect(parseNewCampaigns('[{"id":"x"}]')).toEqual([]);
});
