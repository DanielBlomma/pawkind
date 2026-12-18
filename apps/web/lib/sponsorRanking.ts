import type { Cause } from "./campaigns";
import type { PublicView } from "./publicCampaign";

/**
 * Sponsor recommendations (B-31, #2579). Only fixed rules rank: no random, no time, no photo score.
 * Rules in sequence: the filter type, a verified need, the remaining need within the amount.
 */
export const rankRules = ["cause", "verified", "amount"] as const;
export type RankRule = (typeof rankRules)[number];

export interface RankInput {
  /** "" is all types: the rule "cause" never matches. */
  cause: Cause | "";
  /** The valid amount, else null. */
  amount: number | null;
}

export interface Recommendation {
  view: PublicView;
  /** The matched rules, in the rule sequence. */
  rules: RankRule[];
}

/** In whole sen, without float errors. */
export const remainingNeed = ({ campaign }: PublicView) => Math.round((campaign.target - campaign.raised) * 100) / 100;

function matchedRules(view: PublicView, { cause, amount }: RankInput): RankRule[] {
  const matches: Record<RankRule, boolean> = {
    cause: cause !== "" && view.campaign.cause === cause,
    verified: view.campaign.verified,
    amount: amount !== null && remainingNeed(view) <= amount,
  };
  return rankRules.filter((rule) => matches[rule]);
}

function compare(a: Recommendation, b: Recommendation): number {
  for (const rule of rankRules) {
    const difference = Number(b.rules.includes(rule)) - Number(a.rules.includes(rule));
    if (difference !== 0) return difference;
  }
  const need = remainingNeed(a.view) - remainingNeed(b.view);
  if (need !== 0) return need;
  const [idA, idB] = [a.view.campaign.id, b.view.campaign.id];
  return idA < idB ? -1 : idA > idB ? 1 : 0;
}

/** Up to 3 campaigns that match one rule or more, best first. */
export function recommend(views: PublicView[], input: RankInput): Recommendation[] {
  return views
    .map((view) => ({ view, rules: matchedRules(view, input) }))
    .filter(({ rules }) => rules.length > 0)
    .sort(compare)
    .slice(0, 3);
}
