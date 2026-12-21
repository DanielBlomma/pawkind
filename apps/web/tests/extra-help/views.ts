import { campaignLabels } from "../../lib/campaignLabels";
import type { DetailView } from "../../lib/publicCampaign";
import { apiView } from "../api-pages/apiView";

/** A copy of the API test campaign with another id and the label flag of the adoption-wait model. */
export function view(id: string, needs_extra_help?: boolean): DetailView {
  const campaign = { ...apiView.campaign, id, name: { en: `Name ${id}`, ms: `Nama ${id}` }, needs_extra_help };
  return { ...apiView, campaign, labels: campaignLabels(campaign, Date.now()) };
}

export const label = { en: "Needs extra help", ms: "Perlu bantuan tambahan" } as const;
