import { readFileSync } from "node:fs";

import { dashboardCampaigns } from "../../../../apps/web/lib/shelterDashboard";

/** The Draft and In review demo campaigns of the shelter dashboard. The public must never see them. */
export const hiddenCampaigns = dashboardCampaigns.filter((campaign) => campaign.status !== "published");

/** The ids of the campaigns that the API seed has with another status than published. */
export function unpublishedSeedIds(): string[] {
  const file = new URL("../../../../services/api/app/seed/demo_fixtures.json", import.meta.url);
  const seed = JSON.parse(readFileSync(file, "utf-8")) as { campaigns: { slug: string; status: string }[] };
  return seed.campaigns.filter((campaign) => campaign.status !== "published").map((campaign) => campaign.slug);
}
