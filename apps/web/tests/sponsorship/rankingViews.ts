import type { Cause } from "../../lib/campaigns";
import { campaignViews } from "../../lib/campaigns";
import type { PublicView } from "../../lib/publicCampaign";
import { recommend } from "../../lib/sponsorRanking";

/** A test campaign with a target of RM 1,000 and this remaining need. */
const base = campaignViews[0];
export const view = (id: string, cause: Cause, need: number, verified = true): PublicView => ({
  ...base,
  campaign: { ...base.campaign, id, cause, target: 1000, raised: 1000 - need, verified },
});

/** The recommendations as "id:rule+rule". */
export const ids = (views: PublicView[], cause: Cause | "", amount: number | null) =>
  recommend(views, { cause, amount }).map(({ view: { campaign }, rules }) => `${campaign.id}:${rules.join("+")}`);
