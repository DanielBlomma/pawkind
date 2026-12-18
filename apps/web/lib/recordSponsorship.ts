"use server";

import { uuidPattern } from "./donationSteps";
import type { SponsorshipChoice } from "./sponsorshipChoice";

/** The record of the API, when it agrees with the choice. */
export type ApiSponsorship = { reference: string; createdAt: string };
export type SponsorshipResult = { sponsorship: ApiSponsorship } | { error: "rejected" | "unavailable" };

const timeoutMs = 5000;

function toSponsorship(body: Record<string, unknown> | null, { campaignIds, amount }: SponsorshipChoice): ApiSponsorship | null {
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

/**
 * Records one simulated sponsorship with POST /sponsorships of the API (API_URL). The same key gives the same record.
 * A 4xx answer is "rejected"; no answer, a 5xx or a body that does not agree with the choice is "unavailable".
 */
export async function recordSponsorship(choice: SponsorshipChoice, key: string): Promise<SponsorshipResult> {
  try {
    const response = await fetch(`${process.env.API_URL}/sponsorships`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({
        campaign_ids: choice.campaignIds,
        amount: choice.amount,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status >= 400 && response.status < 500) return { error: "rejected" };
    const sponsorship = response.status === 201 ? toSponsorship(await response.json(), choice) : null;
    return sponsorship ? { sponsorship } : { error: "unavailable" };
  } catch {
    return { error: "unavailable" };
  }
}
