import { member } from "../campaign-step/member";
import { campaignViews } from "../../lib/campaigns";
import { toView, type ApiCampaign } from "../../lib/apiCampaignView";
import type { CardCampaign } from "../../lib/publicCampaign";

type Card = ApiCampaign<CardCampaign>;
export { member };

/** GET /campaigns: the demo campaigns (Lucky is fully funded), an open member campaign and one that is fully funded. */
export const apiCards = [
  ...campaignViews.map(({ campaign, animal, shelter }) => ({
    ...campaign,
    raised: campaign.id === "lucky-rescue" ? campaign.target : campaign.raised,
    animal,
    shelter,
  })),
  member,
  { ...member, id: "full-1a2b3c4d", raised: member.target },
] as Card[];
export const apiViews = apiCards.map(toView);

/** The names and the amounts of the parts, with normal spaces. */
export const rows = () =>
  [...document.querySelectorAll(".pk-card > .donate-summary dt, .pk-card > .donate-summary dd")].map((e) => e.textContent!.replace(/\s/g, " "));
