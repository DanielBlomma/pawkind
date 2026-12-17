import { expect, test } from "vitest";

import { campaigns } from "../lib/campaigns";
import { campaignStatuses, dashboardCampaigns, demoShelterId } from "../lib/shelterDashboard";

test("the demo shelter has at least one campaign of each status", () => {
  for (const status of campaignStatuses) {
    expect(dashboardCampaigns.filter((campaign) => campaign.status === status).length, status).toBeGreaterThan(0);
  }
  expect(dashboardCampaigns.every((campaign) => campaign.animal.shelterId === demoShelterId)).toBe(true);
});

test("the published campaigns are the public campaigns of the demo shelter, and the others are not public", () => {
  const published = dashboardCampaigns.filter((campaign) => campaign.status === "published").map((campaign) => campaign.id);
  expect(published).toEqual(campaigns.filter((campaign) => campaign.shelterId === demoShelterId).map((campaign) => campaign.id));
  const publicIds = new Set(campaigns.map((campaign) => campaign.id));
  for (const campaign of dashboardCampaigns.filter((item) => item.status !== "published")) {
    expect(publicIds.has(campaign.id), campaign.id).toBe(false);
  }
});
