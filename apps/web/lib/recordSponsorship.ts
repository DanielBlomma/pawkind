"use server";

import { toSponsorship, type ApiSponsorship } from "./apiSponsorship";
import { clientHeaders } from "./clientHeaders";
import type { SponsorshipChoice } from "./sponsorshipChoice";

export type { ApiSponsorship };
export type SponsorshipResult = { sponsorship: ApiSponsorship } | { error: "rejected" | "tooMany" | "unavailable" };

const timeoutMs = 5000;

/**
 * Records one simulated sponsorship with POST /sponsorships of the API (API_URL). The same key gives the same record.
 * 429 is the rate limit (B-33). Another 4xx answer is "rejected"; no answer, a 5xx or a body that does not agree with
 * the choice is "unavailable".
 */
export async function recordSponsorship(choice: SponsorshipChoice, key: string): Promise<SponsorshipResult> {
  try {
    const response = await fetch(`${process.env.API_URL}/sponsorships`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key, ...(await clientHeaders()) },
      body: JSON.stringify({ campaign_ids: choice.campaignIds, amount: choice.amount }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 429) return { error: "tooMany" };
    if (response.status >= 400 && response.status < 500) return { error: "rejected" };
    const sponsorship = response.status === 201 ? toSponsorship(await response.json(), choice) : null;
    return sponsorship ? { sponsorship } : { error: "unavailable" };
  } catch {
    return { error: "unavailable" };
  }
}
