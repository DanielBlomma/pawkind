/**
 * The choice of a simulated company sponsorship (B-15): one campaign or more and one amount.
 * The web app splits the amount as evenly as possible, in whole sen, over the selected campaigns (Daniel, memory #2329).
 */
import { campaignViews, type CampaignView } from "./campaigns";

/** The smallest and the largest amount of one simulated sponsorship, in MYR. A decision of Daniel. Change it only here. */
export const sponsorshipLimits = { min: 100, max: 50_000 } as const;

/** The campaigns that a sponsor can select: each public campaign that still needs money, in the fixture sequence. */
export const sponsorOpportunities: CampaignView[] = campaignViews.filter(({ campaign }) => campaign.raised < campaign.target);

const demoIds = campaignViews.map(({ campaign }) => campaign.id);

/**
 * The ids in a comma list, for example "milo-vaccines,lucky-rescue", without empty and repeated ids. The demo campaigns
 * come first, in the fixture sequence. The campaigns of the API decide which ids are valid (openCampaigns).
 */
export function parseCampaignIds(text: string | undefined): string[] {
  const ids = new Set((text ?? "").split(",").filter(Boolean));
  return [...demoIds.filter((id) => ids.has(id)), ...[...ids].filter((id) => !demoIds.includes(id))];
}

/** The selection and the amount that the sponsor confirms. */
export interface SponsorshipChoice {
  campaignIds: string[];
  amount: number;
}

/** The query of the review page, for example "?campaigns=milo-vaccines,lucky-rescue&amount=500". */
export function choiceQuery({ campaignIds, amount }: SponsorshipChoice): string {
  return `?campaigns=${campaignIds.join(",")}&amount=${amount}`;
}
