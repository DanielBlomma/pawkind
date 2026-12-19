import type { PublicView } from "./publicCampaign";

/** The counts of the hero bar: the campaigns that still need money, and the shelters of the published campaigns. */
export function discoverCounts(list: PublicView[]) {
  return {
    open: list.filter(({ campaign }) => campaign.raised < campaign.target).length,
    shelters: new Set(list.map(({ shelter }) => shelter.id)).size,
  };
}
