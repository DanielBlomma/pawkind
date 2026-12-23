/** The receipt of this tab that goes into the new account, and the local Follow of its campaign. */
export type TabReceipt = { reference: string; claimToken: string; campaignId: string; follow: boolean };

/** The account exists: is the receipt in it, and did the account save the local Follow (true without a Follow)? */
export type SignupDone = { claimed: boolean; followSaved: boolean };

export type DonorSignupResult = SignupDone | { error: "taken" | "invalid" | "tooMany" | "unavailable" };
