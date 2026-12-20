import { expect, test } from "vitest";

import { campaignViews, filterCampaigns, noFilters } from "../lib/campaigns";

const ids = (views: typeof campaignViews) => views.map((view) => view.campaign.id);

test("the search finds the campaign name, the purpose, the animal and the shelter in the current locale", () => {
  const search = (query: string, locale: "en" | "ms") =>
    ids(filterCampaigns(campaignViews, { ...noFilters, query }, locale));
  expect(search("  BELLA ", "en")).toEqual(["bella-leg-surgery"]);
  expect(search("vaksin", "ms")).toEqual(["milo-vaccines"]);
  expect(search("vaksin", "en")).toEqual([]);
  expect(search("stomach", "en")).toEqual(["coco-food"]);
  expect(search("island animal", "ms")).toEqual(["coco-food", "rimau-eye-treatment"]);
  // Accents do not matter.
  expect(search("bélla", "en")).toEqual(["bella-leg-surgery"]);
});
