/** Keeps a confirmed sponsorship in the browser tab. The API keeps the record (B-31). */
import { localDate } from "./reference";
import type { SponsorshipChoice } from "./sponsorshipChoice";
import { sponsorshipParts, type Sponsorship } from "./sponsorshipParts";
import { findSponsorship, parseSponsorships, sponsorshipsKey } from "./sponsorshipStore";

const sameChoice = (sponsorship: Sponsorship, choice: SponsorshipChoice) =>
  sponsorship.amount === choice.amount &&
  sponsorship.parts.length === choice.campaignIds.length &&
  sponsorship.parts.every((part, index) => part.campaignId === choice.campaignIds[index]);

/**
 * Keeps the sponsorship of one confirmation. When the reference has a sponsorship of the same choice, it returns it
 * and keeps no second one. It throws when the reference belongs to another choice, or when the browser does not allow the storage.
 */
export function saveSponsorship(reference: string, choice: SponsorshipChoice, moment = new Date()): Sponsorship {
  const stored = sessionStorage.getItem(sponsorshipsKey);
  const existing = findSponsorship(stored, reference);
  if (existing) {
    if (sameChoice(existing, choice)) return existing;
    throw new Error(`The reference ${reference} belongs to another sponsorship`);
  }
  const sponsorship: Sponsorship = {
    reference,
    amount: choice.amount,
    parts: sponsorshipParts(choice),
    date: localDate(moment),
  };
  sessionStorage.setItem(sponsorshipsKey, JSON.stringify({ ...parseSponsorships(stored), [reference]: sponsorship }));
  return sponsorship;
}
