import { uuidPattern } from "./donationSteps";
import type { SponsorshipChoice } from "./sponsorshipChoice";

/** The record of the API, when it agrees with the choice. */
export type ApiSponsorship = { reference: string; createdAt: string };

/** The record of a 201 answer, or null when the body does not agree with the choice. */
export function toSponsorship(
  body: Record<string, unknown> | null,
  { campaignIds, amount }: SponsorshipChoice,
): ApiSponsorship | null {
  const { reference, created_at: createdAt, campaign_ids: ids } = body ?? {};
  const valid =
    typeof reference === "string" &&
    uuidPattern.test(reference) &&
    JSON.stringify(ids) === JSON.stringify(campaignIds) &&
    body?.amount === amount &&
    typeof createdAt === "string" &&
    !Number.isNaN(Date.parse(createdAt)) &&
    body.simulated === true;
  return valid ? { reference, createdAt } : null;
}
