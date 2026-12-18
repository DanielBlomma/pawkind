import { apiGet } from "./apiGet";
import { shelterCampaigns } from "./shelterDashboard";

/** The donation list of one campaign for the shelter that owns it (services/api/app/shelters). */
export interface ShelterDonations {
  campaign_id: string;
  raised: number;
  /** Newest first. demo is true for a seed donation and false for a simulated donation (#2127). */
  donations: { created_at: string; amount: number; demo: boolean }[];
}

export type DashboardDonations = Record<string, ShelterDonations>;

const path = (shelterId: string, id: string) =>
  `/shelters/${encodeURIComponent(shelterId)}/campaigns/${encodeURIComponent(id)}/donations`;

/**
 * The donations of each published campaign of the shelter, or null when one request fails or gives 404 (#2490). The
 * dashboard then shows the error of Discover and no amount. The headers give the session of the member (B-19).
 */
export async function fetchDashboardDonations(shelterId: string, headers?: HeadersInit): Promise<DashboardDonations | null> {
  const ids = shelterCampaigns(shelterId)
    .filter((campaign) => campaign.status === "published")
    .map((campaign) => campaign.id);
  const answers = await Promise.all(ids.map((id) => apiGet<ShelterDonations>(path(shelterId, id), headers)));
  if (answers.some((answer) => answer === null || answer === "not-found")) return null;
  return Object.fromEntries(ids.map((id, index) => [id, answers[index] as ShelterDonations]));
}
