import { fetchCampaign } from "./campaignApi";
import { withLabels } from "./publicCampaign";

/** The campaign page data of fetchCampaign, with the labels at the time after the API answer (B-73). */
export async function labelledCampaign(id: string) {
  const view = await fetchCampaign(id);
  return typeof view === "object" && view !== null ? withLabels(view, Date.now()) : view;
}
