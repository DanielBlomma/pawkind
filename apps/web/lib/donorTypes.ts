/** The receipt of this tab that goes into the new account, and the local Follow of its campaign. */
export type TabReceipt = { reference: string; claimToken: string; campaignId: string; follow: boolean };
export type DonorSignupResult =
  | { ok: true }
  | { error: "claimFailed" | "taken" | "invalid" | "tooMany" | "unavailable" };
