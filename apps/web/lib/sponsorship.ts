/**
 * The simulated company sponsorship (B-15). The sponsor selects one campaign or more and gives one amount.
 * The amount splits in equal parts over the selected campaigns (Daniel, memory #2329).
 * The prototype has no server, so a confirmed sponsorship stays only in the sessionStorage of the browser tab.
 * A sponsorship never changes the public progress of a campaign. No company name and no card data are kept.
 */
import { campaignViews, type CampaignView } from "./campaigns";
import { localDate, newReference, referencePattern } from "./receipts";

/** The smallest and the largest amount of one simulated sponsorship, in MYR. A decision of Daniel. Change it only here. */
export const sponsorshipLimits = { min: 100, max: 50_000 } as const;

/** The campaigns that a sponsor can select: each public campaign that still needs money, in the fixture sequence. */
export const sponsorOpportunities: CampaignView[] = campaignViews.filter(({ campaign }) => campaign.raised < campaign.target);

/**
 * The known opportunity ids in a comma list, for example "milo-vaccines,lucky-rescue".
 * Unknown and repeated ids are ignored. The result has the fixture sequence.
 */
export function parseCampaignIds(text: string | undefined): string[] {
  const ids = new Set((text ?? "").split(","));
  return sponsorOpportunities.map(({ campaign }) => campaign.id).filter((id) => ids.has(id));
}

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

export interface Sponsorship {
  /** For example "SIM-7KQ4-M2XD". The prefix SIM shows that the sponsorship is simulated. */
  reference: string;
  /** The full amount in MYR. It is equal to the sum of the parts. */
  amount: number;
  parts: SponsorshipPart[];
  /** The date of the confirmation in the time zone of the browser, as YYYY-MM-DD. */
  date: string;
}

/** The selection and the amount that the sponsor confirms. */
export interface SponsorshipChoice {
  campaignIds: string[];
  amount: number;
}

export const sponsorshipsKey = "pawkind-sponsorships";

/** The parts of a choice: one part for each campaign, in the sequence of the campaign ids. */
export function sponsorshipParts({ campaignIds, amount }: SponsorshipChoice): SponsorshipPart[] {
  const parts = splitAmount(amount, campaignIds.length);
  return campaignIds.map((campaignId, index) => ({ campaignId, amount: parts[index] }));
}

/** The query of the review page, for example "?campaigns=milo-vaccines,lucky-rescue&amount=500". */
export function choiceQuery({ campaignIds, amount }: SponsorshipChoice): string {
  return `?campaigns=${campaignIds.join(",")}&amount=${amount}`;
}

/** Reads the stored sponsorships. Text that is not a sponsorship list gives no sponsorships. */
export function parseSponsorships(stored: string | null | undefined): Record<string, Sponsorship> {
  if (!stored) return {};
  try {
    const value: unknown = JSON.parse(stored);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, Sponsorship>) : {};
  } catch {
    return {};
  }
}

/** The stored text, or null when the browser does not allow the storage. */
export function readStoredSponsorships(): string | null {
  try {
    return sessionStorage.getItem(sponsorshipsKey);
  } catch {
    return null;
  }
}

function storedSponsorship(sponsorships: Record<string, Sponsorship>, reference: string): Sponsorship | undefined {
  return Object.hasOwn(sponsorships, reference) ? sponsorships[reference] : undefined;
}

const sameChoice = (sponsorship: Sponsorship, choice: SponsorshipChoice) =>
  sponsorship.amount === choice.amount &&
  sponsorship.parts.length === choice.campaignIds.length &&
  sponsorship.parts.every((part, index) => part.campaignId === choice.campaignIds[index]);

/**
 * The reference of one confirmation. The review URL keeps it, so a reload or a second try uses the same reference.
 * A reference from the URL is used when no sponsorship has it, or when its sponsorship is the same choice. Else a new one starts.
 */
export function sponsorshipReference(stored: string | null | undefined, fromUrl: string | null, choice: SponsorshipChoice): string {
  if (fromUrl && referencePattern.test(fromUrl)) {
    const sponsorship = storedSponsorship(parseSponsorships(stored), fromUrl);
    if (!sponsorship || sameChoice(sponsorship, choice)) return fromUrl;
  }
  return newReference();
}

/**
 * Keeps the sponsorship of one confirmation. When the reference has a sponsorship of the same choice, it returns it
 * and keeps no second one. It throws when the reference belongs to another choice, or when the browser does not allow the storage.
 */
export function saveSponsorship(reference: string, choice: SponsorshipChoice, moment = new Date()): Sponsorship {
  const sponsorships = parseSponsorships(sessionStorage.getItem(sponsorshipsKey));
  const existing = storedSponsorship(sponsorships, reference);
  if (existing) {
    if (sameChoice(existing, choice)) return existing;
    throw new Error(`The reference ${reference} belongs to another sponsorship`);
  }
  const sponsorship: Sponsorship = { reference, amount: choice.amount, parts: sponsorshipParts(choice), date: localDate(moment) };
  sponsorships[reference] = sponsorship;
  sessionStorage.setItem(sponsorshipsKey, JSON.stringify(sponsorships));
  return sponsorship;
}

/** The sponsorship with this reference, or undefined. */
export function findSponsorship(stored: string | null | undefined, reference: string): Sponsorship | undefined {
  return storedSponsorship(parseSponsorships(stored), reference);
}
