import type { Campaign } from "../lib/campaigns";
import { formatDate } from "../lib/date";
import { formatMoney } from "../lib/money";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

/** Helpers of the B-14 dashboard test. The sum is calculated here, not with the helper of the app. */

const messages = { en, ms };
type Loc = keyof typeof messages;

export const cells = (rows: NodeListOf<Element>) => [...rows].map((row) => [...row.children].map((cell) => cell.textContent));
export const sum = (campaign: Campaign) => campaign.donations.reduce((total, donation) => total + donation.amount, 0);

export function expectedRows(campaign: Campaign, locale: Loc) {
  if (campaign.donations.length === 0) return [[messages[locale].Shelter.noDonations]];
  return campaign.donations.map((donation) => [formatDate(donation.date, locale), formatMoney(donation.amount, locale)]);
}
