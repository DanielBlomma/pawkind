"use server";

import { uuidPattern } from "./donationSteps";
import { visitHeaders } from "./visitHeaders";

/** The receipt of the API, when it agrees with the donation. "createdAt" is an ISO time. */
export type ApiReceipt = { reference: string; campaignId: string; amount: number; createdAt: string };
export type DonationResult = { receipt: ApiReceipt } | { error: "rejected" | "unavailable" };

const timeoutMs = 5000;

function toReceipt(body: Record<string, unknown> | null, campaignId: string, amount: number): ApiReceipt | null {
  const { reference, created_at: createdAt } = body ?? {};
  const valid =
    typeof reference === "string" &&
    uuidPattern.test(reference) &&
    body?.campaign_id === campaignId &&
    body.amount === amount &&
    typeof createdAt === "string" &&
    !Number.isNaN(Date.parse(createdAt)) &&
    body.simulated === true;
  return valid ? { reference, campaignId, amount, createdAt } : null;
}

/**
 * Records one simulated donation with POST /donations of the API (API_URL). The same key gives the same receipt and
 * no second record. A 4xx answer is "rejected"; no answer, a 5xx or a body that is not the receipt is "unavailable".
 */
export async function recordDonation(campaignId: string, amount: number, key: string, session = ""): Promise<DonationResult> {
  try {
    const response = await fetch(`${process.env.API_URL}/donations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key, ...(session ? await visitHeaders(session) : {}) },
      body: JSON.stringify({ campaign_id: campaignId, amount }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status >= 400 && response.status < 500) return { error: "rejected" };
    const receipt = response.status === 201 ? toReceipt(await response.json(), campaignId, amount) : null;
    return receipt ? { receipt } : { error: "unavailable" };
  } catch {
    return { error: "unavailable" };
  }
}
