import { expect, test } from "vitest";

import { campaignViews, campaigns, filterCampaigns, noFilters } from "../lib/campaigns";

const ids = (views: typeof campaignViews) => views.map((view) => view.campaign.id);

test("each campaign has a unique stable id and all fields of the browse card", () => {
  expect(new Set(ids(campaignViews)).size).toBe(campaigns.length);
  for (const campaign of campaigns) {
    expect(campaign.id).toMatch(/^[a-z0-9-]+$/);
    for (const text of [campaign.name, campaign.purpose, campaign.verification]) {
      expect(text.en).not.toBe("");
      expect(text.ms).not.toBe("");
    }
    expect(campaign.target).toBeGreaterThan(0);
    expect(campaign.raised).toBeGreaterThanOrEqual(0);
  }
});

test("no filter shows all campaigns in the fixture sequence", () => {
  expect(ids(filterCampaigns(campaignViews, noFilters, "en"))).toEqual(campaigns.map((campaign) => campaign.id));
});

test("each filter keeps only the campaigns with its value", () => {
  const filter = (filters: Partial<typeof noFilters>) =>
    filterCampaigns(campaignViews, { ...noFilters, ...filters }, "en");
  expect(ids(filter({ species: "dog" }))).toEqual(["bella-leg-surgery", "coco-food", "lucky-rescue", "max-sterilisation"]);
  expect(ids(filter({ location: "penang" }))).toEqual(["coco-food", "rimau-eye-treatment"]);
  expect(ids(filter({ cause: "sterilisation" }))).toEqual(["oyen-sterilisation", "max-sterilisation"]);
  expect(ids(filter({ species: "cat", location: "selangor", cause: "sterilisation" }))).toEqual(["oyen-sterilisation"]);
  expect(filter({ species: "cat", cause: "rescue" })).toEqual([]);
});

test("the image does not change the sequence", () => {
  const swapped = campaignViews.map((view, index) => ({
    ...view,
    animal: { ...view.animal, image: campaignViews[campaignViews.length - 1 - index].animal.image },
  }));
  expect(ids(filterCampaigns(swapped, noFilters, "en"))).toEqual(ids(campaignViews));
});
