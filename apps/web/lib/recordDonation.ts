"use server";

import { toReceipt, type ApiReceipt } from "./apiReceipt";
import { clientHeaders } from "./clientHeaders";
import type { PaymentMethod } from "./paymentMethod";
import { sessionHeaders } from "./session";
import { visitHeaders } from "./visitHeaders";

export type { ApiReceipt };
export type DonationResult = { receipt: ApiReceipt } | { error: "rejected" | "tooMany" | "unavailable" };

const timeoutMs = 5000;

/**
 * Records one simulated donation and its simulated payment method with POST /donations of the API (API_URL). The same
 * key gives the same receipt and no second record. 429 is the rate limit (B-33). Another 4xx answer is "rejected"; no answer, a 5xx or a body that is
 * not the receipt is "unavailable". The claim token (B-119) and the session cookie of a logged-in donor go with it.
 */
export async function recordDonation(
  campaignId: string,
  amount: number,
  method: PaymentMethod,
  key: string,
  session = "",
  claimToken = "",
): Promise<DonationResult> {
  try {
    const response = await fetch(`${process.env.API_URL}/donations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
        ...(await clientHeaders()),
        ...(session ? await visitHeaders(session) : {}),
        ...(await sessionHeaders()),
      },
      body: JSON.stringify({ campaign_id: campaignId, amount, method, ...(claimToken && { claim_token: claimToken }) }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 429) return { error: "tooMany" };
    if (response.status >= 400 && response.status < 500) return { error: "rejected" };
    const receipt = response.status === 201 ? toReceipt(await response.json(), campaignId, amount, method) : null;
    return receipt ? { receipt } : { error: "unavailable" };
  } catch {
    return { error: "unavailable" };
  }
}
