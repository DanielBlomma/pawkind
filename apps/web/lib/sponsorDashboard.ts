/**
 * The data of the sponsor dashboard (B-15): the simulated amount for each campaign, over all sponsorships of the tab.
 * Decision of Daniel (memory #2329): the dashboard shows only the amount per campaign and the progress.
 */
import type { PublicView } from "./publicCampaign";
import { parseSponsorships } from "./sponsorship";

export interface SponsoredCampaign {
  view: PublicView;
  /** The sum of the parts for this campaign in MYR. */
  amount: number;
}

/** The sum of the stored parts for each campaign id, in whole sen (cents). */
function centsPerCampaign(stored: string | null | undefined): Map<string, number> {
  const cents = new Map<string, number>();
  for (const sponsorship of Object.values(parseSponsorships(stored))) {
    for (const part of Array.isArray(sponsorship?.parts) ? sponsorship.parts : []) {
      const value = Math.round(Number(part?.amount) * 100);
      if (Number.isFinite(value)) cents.set(part.campaignId, (cents.get(part.campaignId) ?? 0) + value);
    }
  }
  return cents;
}

/** The sponsored campaigns of the API list, in the sequence of the list. Unknown campaign ids are ignored. */
export function sponsoredCampaigns(stored: string | null | undefined, views: PublicView[]): SponsoredCampaign[] {
  const cents = centsPerCampaign(stored);
  return views
    .filter(({ campaign }) => cents.has(campaign.id))
    .map((view) => ({ view, amount: (cents.get(view.campaign.id) ?? 0) / 100 }));
}
