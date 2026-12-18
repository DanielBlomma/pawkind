import type { PublicView } from "./publicCampaign";

/** The campaigns of the API that a sponsor can select: each one that still needs money, in the API sequence. */
export function openCampaigns(views: PublicView[]): PublicView[] {
  return views.filter(({ campaign }) => campaign.raised < campaign.target);
}

/** The ids (for example from the URL) that are campaigns of the list, in the sequence of the ids. */
export function idsInList(ids: string[], views: PublicView[]): string[] {
  return ids.filter((id) => views.some(({ campaign }) => campaign.id === id));
}
