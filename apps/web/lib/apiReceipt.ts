import { uuidPattern } from "./donationSteps";
import type { PaymentMethod } from "./paymentMethod";

/** The receipt of the API, when it agrees with the donation. "createdAt" is an ISO time. */
export type ApiReceipt = { reference: string; campaignId: string; amount: number; createdAt: string };

/** The receipt of a 201 answer, or null when the body does not agree with the donation. */
export function toReceipt(
  body: Record<string, unknown> | null,
  campaignId: string,
  amount: number,
  method: PaymentMethod,
): ApiReceipt | null {
  const { reference, created_at: createdAt } = body ?? {};
  const valid =
    typeof reference === "string" &&
    uuidPattern.test(reference) &&
    body?.campaign_id === campaignId &&
    body.amount === amount &&
    body.method === method &&
    typeof createdAt === "string" &&
    !Number.isNaN(Date.parse(createdAt)) &&
    body.simulated === true;
  return valid ? { reference, campaignId, amount, createdAt } : null;
}
