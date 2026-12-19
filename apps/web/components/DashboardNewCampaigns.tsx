import type { OwnCampaign } from "../lib/ownCampaign";
import { NewCampaignCards } from "./NewCampaignCards";
import { OwnCampaignCard } from "./OwnCampaignCard";

/**
 * The new campaigns of the dashboard: of the browser tab, and of the API for an approved own shelter (own, B-22). Its
 * tab has only the drafts of the time when it waited for review. own is null when the API does not answer.
 */
export function DashboardNewCampaigns({ api, own }: { api: boolean; own?: OwnCampaign[] | null }) {
  return (
    <>
      {api && own?.map((campaign) => <OwnCampaignCard key={campaign.id} campaign={campaign} />)}
      <NewCampaignCards />
    </>
  );
}
