import { campaignViews } from "../../lib/campaigns";
import type { PublicView } from "../../lib/publicCampaign";

/** A list as the API gives it after donations: Milo has RM 127 of RM 500, and Lucky is fully funded. */
export const apiList: PublicView[] = campaignViews.map((view) => {
  const { id, target } = view.campaign;
  if (id === "milo-vaccines") return { ...view, campaign: { ...view.campaign, raised: 127 } };
  return id === "lucky-rescue" ? { ...view, campaign: { ...view.campaign, raised: target } } : view;
});

export const miloProgress = { en: "RM 127 raised of RM 500 (25%)", ms: "RM 127 terkumpul daripada RM 500 (25%)" };
