/**
 * The labels of a campaign (B-73). Each label comes only from data that the API gives, in this fixed priority. A label
 * never hides a campaign and never changes the order of a list.
 */
export const labelKeys = ["needsExtraHelp", "almostThere", "verifiedNeed", "new"] as const;
export type LabelKey = (typeof labelKeys)[number];

/** A card and the featured campaign show only the first labels; the campaign page shows all. */
export const cardLabelMax = 2;

const newDays = 7 * 24 * 60 * 60 * 1000;

export interface LabelData {
  needs_extra_help?: boolean;
  verified: boolean;
  raised: number;
  target: number;
  published_at?: string | null;
}

const sen = (amount: number) => Math.round(amount * 100);

/** 80 % or more of a positive target. It stays after the target, because donations continue (#2827). */
function almostThere({ raised, target }: LabelData) {
  return sen(target) > 0 && sen(raised) * 5 >= sen(target) * 4;
}

/** The campaign became public 0 to 7 days before now, both limits included. */
function isNew({ published_at }: LabelData, now: number) {
  const age = published_at ? now - Date.parse(published_at) : Number.NaN;
  return age >= 0 && age <= newDays;
}

/** The labels that apply to the campaign at the time now (ms), in the fixed priority. */
export function campaignLabels(campaign: LabelData, now: number): LabelKey[] {
  const rules: Record<LabelKey, boolean> = {
    needsExtraHelp: campaign.needs_extra_help === true,
    almostThere: almostThere(campaign),
    verifiedNeed: campaign.verified === true,
    new: isNew(campaign, now),
  };
  return labelKeys.filter((key) => rules[key]);
}
