import { donorSignUp } from "./donorActions";
import type { DonorSignupResult, TabReceipt } from "./donorTypes";
import { isFollowing, readStoredFollows } from "./follows";
import { setPending } from "./pendingClaims";
import type { Receipt } from "./receipts";

/** The receipt of this tab for the new account, and the local Follow of its animal (lib/follows.ts). */
export function tabReceipt({ reference, claimToken = "", campaignId }: Receipt, animalId: string): TabReceipt {
  return { reference, claimToken, campaignId, follow: isFollowing(readStoredFollows(), animalId) };
}

/**
 * The sign-up of the account form with the receipt of the tab. A failed request (no network) is no answer. A receipt
 * outside the new account gets the pending mark of the tab, so Try again stays after a reload.
 */
export async function sendSignup(email: string, password: string, receipt: Receipt, animalId: string) {
  const unavailable: DonorSignupResult = { error: "unavailable" };
  const result = await donorSignUp(email.trim(), password, tabReceipt(receipt, animalId)).catch(() => unavailable);
  if (!("error" in result)) setPending(receipt.reference, !result.claimed);
  return result;
}
