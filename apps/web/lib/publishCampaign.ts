import { checkParts, trimParts, type DraftParts } from "./draftParts";
import { newCampaignsKey, parseNewCampaigns } from "./newCampaignStore";

/**
 * Keeps the approved text of a new campaign and sets the status Published (#2366). The campaign stays in this tab
 * only, so donors never see it in Discover. It throws when a part is not valid, the campaign is unknown, or the
 * browser does not let the demo keep it.
 */
export function publishNewCampaign(id: string, parts: DraftParts) {
  if (Object.keys(checkParts(parts)).length > 0) throw new Error("The draft has a part that is not valid");
  const list = parseNewCampaigns(sessionStorage.getItem(newCampaignsKey));
  if (!list.some((campaign) => campaign.id === id)) throw new Error("Unknown campaign");
  const approved = trimParts(parts);
  const next = list.map((campaign) =>
    campaign.id === id ? { ...campaign, parts: approved, status: "published" as const } : campaign,
  );
  sessionStorage.setItem(newCampaignsKey, JSON.stringify(next));
}
