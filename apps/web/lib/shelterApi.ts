import { apiGet } from "./apiGet";
import { dashboardCampaigns, demoShelterId } from "./shelterDashboard";

/** The donation list of one campaign for the shelter that owns it (services/api/app/shelters). */
export interface ShelterDonations {
  campaign_id: string;
  raised: number;
  /** Newest first. demo is true for a seed donation and false for a simulated donation (#2127). */
  donations: { created_at: string; amount: number; demo: boolean }[];
}

export type DashboardDonations = Record<string, ShelterDonations>;

const path = (id: string) => `/shelters/${demoShelterId}/campaigns/${encodeURIComponent(id)}/donations`;

/**
 * The donations of each published campaign of the demo shelter (#2490), or null when one request fails or gives 404.
 * The dashboard then shows the error of Discover and no amount.
 */
export async function fetchDashboardDonations(): Promise<DashboardDonations | null> {
  const ids = dashboardCampaigns.filter((campaign) => campaign.status === "published").map((campaign) => campaign.id);
  const answers = await Promise.all(ids.map((id) => apiGet<ShelterDonations>(path(id))));
  if (answers.some((answer) => answer === null || answer === "not-found")) return null;
  return Object.fromEntries(ids.map((id, index) => [id, answers[index] as ShelterDonations]));
}
