import { toView, type ApiCampaign } from "../apiCampaignView";
import { withLabels, type CardCampaign } from "../publicCampaign";

/** The campaign views of the page, with the labels of one server time, as Discover (B-73). */
export function labelled(campaigns: ApiCampaign<CardCampaign>[]) {
  const now = Date.now();
  return campaigns.map((campaign) => withLabels(toView(campaign), now));
}
