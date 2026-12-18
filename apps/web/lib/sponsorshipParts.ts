import type { SponsorshipChoice } from "./sponsorshipChoice";

/**
 * Splits an amount in equal parts. The parts are in whole sen (cents). When the amount does not split exactly,
 * the first parts get 1 sen more, so the sum of the parts is always equal to the amount.
 * For example, RM 100 in 3 parts gives RM 33.34, RM 33.33 and RM 33.33.
 */
export function splitAmount(amount: number, count: number): number[] {
  const cents = Math.round(amount * 100);
  const base = Math.floor(cents / count);
  const rest = cents % count;
  return Array.from({ length: count }, (_, index) => (base + (index < rest ? 1 : 0)) / 100);
}

export interface SponsorshipPart {
  campaignId: string;
  /** The part of the amount in MYR. */
  amount: number;
}

/** A confirmed simulated sponsorship. No company name and no card data are kept. */
export interface Sponsorship {
  /** The id of the API record (older ones: "SIM-7KQ4-M2XD"). */
  reference: string;
  /** The full amount in MYR. It is equal to the sum of the parts. */
  amount: number;
  parts: SponsorshipPart[];
  /** The date of the confirmation in the time zone of the browser, as YYYY-MM-DD. */
  date: string;
}

/** The parts of a choice: one part for each campaign, in the sequence of the campaign ids. */
export function sponsorshipParts({ campaignIds, amount }: SponsorshipChoice): SponsorshipPart[] {
  const parts = splitAmount(amount, campaignIds.length);
  return campaignIds.map((campaignId, index) => ({
    campaignId,
    amount: parts[index],
  }));
}
