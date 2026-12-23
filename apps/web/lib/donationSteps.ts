import { claimToken } from "./claimToken";
import type { ApiReceipt } from "./recordDonation";
import { saveReceipt } from "./saveReceipt";

/** A uuid in the form of the API: lowercase, with hyphens. */
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The idempotency key of this confirmation: the key in the review URL, else a new one. */
export function donationKey(): string {
  const fromUrl = new URLSearchParams(window.location.search).get("key");
  return fromUrl && uuidPattern.test(fromUrl) ? fromUrl : crypto.randomUUID();
}

/** The idempotency key of this confirmation and the claim token of the same key (B-119). */
export function donationIds() {
  const key = donationKey();
  return { key, token: claimToken(key) };
}

/** Keeps the receipt of the API and its claim token in the browser tab. False when the browser does not allow the storage. */
export function keepReceipt({ reference, campaignId, amount, createdAt }: ApiReceipt, claimToken = ""): boolean {
  try {
    saveReceipt(reference, { campaignId, amount, ...(claimToken && { claimToken }) }, new Date(createdAt));
    return true;
  } catch {
    return false;
  }
}
