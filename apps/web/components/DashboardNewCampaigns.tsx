import type { OwnCampaign } from "../lib/ownCampaign";
import { NewCampaignCards } from "./NewCampaignCards";
import { OwnCampaignCard } from "./OwnCampaignCard";

/**
 * The new campaigns of the dashboard: of the API for an approved own shelter (own, B-22), else of the browser tab. own
 * is null when the API does not answer; the dashboard then shows the error above the list.
 */
export function DashboardNewCampaigns({ api, own }: { api: boolean; own?: OwnCampaign[] | null }) {
  if (!api) return <NewCampaignCards />;
  return own?.map((campaign) => <OwnCampaignCard key={campaign.id} campaign={campaign} />);
}
