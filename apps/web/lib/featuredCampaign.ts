import type { PublicView } from "./publicCampaign";

/** The campaign of Chapter 02 when no published campaign has the label "Needs extra help". */
export const defaultFeaturedId = "milo-vaccines";

/**
 * The id of the Chapter 02 campaign: the smallest id of the published campaigns with the label "Needs extra help"
 * (B-71, a decision of the orchestrator), else the default. It does not change the order of the list.
 */
export function featuredId(list: PublicView[] | null): string {
  const ids = (list ?? []).filter((view) => view.campaign.needs_extra_help).map((view) => view.campaign.id);
  return ids.reduce((smallest, id) => (id < smallest ? id : smallest), ids[0] ?? defaultFeaturedId);
}
