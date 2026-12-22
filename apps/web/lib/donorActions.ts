"use server";

import { revalidatePath } from "next/cache";

import { authPost } from "./authPost";
import { donorSend } from "./donorSend";
import type { DonorSignupResult, TabReceipt } from "./donorTypes";

/** Puts the receipt of this tab into the account of the logged-in donor. A second claim changes nothing. */
export async function claimReceipt(reference: string, claimToken: string): Promise<boolean> {
  return donorSend("POST", "/claims", { reference, claim_token: claimToken });
}

/**
 * Starts or stops the follow of a campaign in the account of the logged-in donor. A change clears the router cache of
 * the browser, so Back to a receipt shows the follow of the account, not the old page.
 */
export async function setFollow(campaignId: string, follow: boolean): Promise<boolean> {
  const saved = await donorSend(follow ? "PUT" : "DELETE", `/follows/${encodeURIComponent(campaignId)}`);
  if (saved) revalidatePath("/", "layout");
  return saved;
}

/**
 * Makes a donor account with only the email and the password (B-119) and logs it in. Then the receipt of the tab goes
 * into the account, and the local Follow of its campaign too. "claimFailed": the account exists, but the receipt is
 * not in it. 409 is an email that has an account, and 429 the rate limit of the API (B-33).
 */
export async function donorSignUp(email: string, password: string, receipt: TabReceipt): Promise<DonorSignupResult> {
  const result = await authPost("/auth/donor-signup", { email, password });
  if (result === 409) return { error: "taken" };
  if (result === 429) return { error: "tooMany" };
  if (result !== "ok") return { error: result === 422 ? "invalid" : "unavailable" };
  if (receipt.follow) await setFollow(receipt.campaignId, true);
  return (await claimReceipt(receipt.reference, receipt.claimToken)) ? { ok: true } : { error: "claimFailed" };
}
