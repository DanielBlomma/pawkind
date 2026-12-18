import type { ApiReceipt } from "./recordDonation";
import { saveReceipt } from "./saveReceipt";

/** A uuid in the form of the API: lowercase, with hyphens. */
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The idempotency key of this confirmation: the key in the review URL, else a new one. */
export function donationKey(): string {
  const fromUrl = new URLSearchParams(window.location.search).get("key");
  return fromUrl && uuidPattern.test(fromUrl) ? fromUrl : crypto.randomUUID();
}

/** Keeps the receipt of the API in the browser tab. False when the browser does not allow the storage. */
export function keepReceipt({ reference, campaignId, amount, createdAt }: ApiReceipt): boolean {
  try {
    saveReceipt(reference, { campaignId, amount }, new Date(createdAt));
    return true;
  } catch {
    return false;
  }
}
