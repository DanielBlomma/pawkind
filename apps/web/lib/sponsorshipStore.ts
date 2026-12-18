/**
 * The confirmed sponsorships of the browser tab (sessionStorage). The API keeps the record (B-31);
 * the tab keeps the parts for the confirmation page and the dashboard.
 */
import type { Sponsorship } from "./sponsorshipParts";

export const sponsorshipsKey = "pawkind-sponsorships";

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

/** The sponsorship with this reference, or undefined. */
export function findSponsorship(stored: string | null | undefined, reference: string): Sponsorship | undefined {
  const sponsorships = parseSponsorships(stored);
  return Object.hasOwn(sponsorships, reference) ? sponsorships[reference] : undefined;
}
