import { beforeEach, expect, test } from "vitest";

import { ownDraftsKey, parseNewCampaigns } from "../../lib/newCampaignStore";
import { saveNewCampaign } from "../../lib/saveNewCampaign";
import { photoUrl } from "./helpers";

beforeEach(() => sessionStorage.clear());

const draft = { animalName: "Bobby", species: "dog" as const, age: "", careNeed: "Surgery", target: 500, evidenceName: "a.pdf", photo: photoUrl };

const newCampaignsKey = ownDraftsKey("happy-tails-1a2b3c");

test("a saved draft keeps its place with its new text, and a draft that is gone is not saved", () => {
  const first = saveNewCampaign(draft, newCampaignsKey);
  const second = saveNewCampaign(draft, newCampaignsKey);
  const edited = saveNewCampaign({ ...first, parts: { title: "T", story: "S", need: "N" }, locale: "ms" }, newCampaignsKey);
  expect(parseNewCampaigns(sessionStorage.getItem(newCampaignsKey))).toEqual([second, edited]);
  expect(edited.id).toBe(first.id);
  expect(() => saveNewCampaign({ ...draft, id: "gone" }, newCampaignsKey)).toThrow();
});

test("a stored campaign with bad text parts is left out", () => {
  expect(parseNewCampaigns(JSON.stringify([{ ...draft, id: "bad", parts: { title: "T" } }]))).toEqual([]);
});
