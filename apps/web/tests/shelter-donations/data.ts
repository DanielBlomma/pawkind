import type { DashboardDonations, ShelterDonations } from "../../lib/shelterApi";
import { dashboardCampaigns } from "../../lib/shelterDashboard";

/** Test answers of the donation endpoint for the published campaigns of the dashboard. */

export const published = dashboardCampaigns.filter((campaign) => campaign.status === "published");

/** A simulated donation (newest) and a seed demo donation, as the API gives them. */
export const twoDonations: ShelterDonations = {
  campaign_id: "x",
  raised: 1057.5,
  donations: [
    { created_at: "2026-12-18T23:30:00+00:00", amount: 1007.5, demo: false },
    { created_at: "2026-12-12T00:00:00Z", amount: 50, demo: true },
  ],
};

export const noDonations: ShelterDonations = { campaign_id: "x", raised: 0, donations: [] };

/** The first published campaign has no donations, the others have two. */
export const dashboardDonations: DashboardDonations = Object.fromEntries(
  published.map((campaign, index) => [campaign.id, index === 0 ? noDonations : twoDonations]),
);

export const cells = (rows: NodeListOf<Element>) => [...rows].map((row) => [...row.children].map((cell) => cell.textContent));
