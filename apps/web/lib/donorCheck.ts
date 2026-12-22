import type { DonorSignupResult, TabReceipt } from "./donorActions";
import { isFollowing, readStoredFollows } from "./follows";
import type { Receipt } from "./receipts";

export type DonorField = "email" | "password";
export type DonorError =
  | "errorEmpty"
  | "errorEmail"
  | "errorShort"
  | "errorTaken"
  | "errorInvalid"
  | "errorTooMany"
  | "errorUnavailable";
/** An error of the account form of the receipt (B-119), and the field that has the problem. */
export type DonorProblem = { error: DonorError; field?: DonorField };

/** The same rules as POST /auth/donor-signup: 2 filled fields, an email with @, and 12 characters or more. */
export function checkDonor(email: string, password: string): DonorProblem | null {
  if (!email.trim()) return { error: "errorEmpty", field: "email" };
  if (!password) return { error: "errorEmpty", field: "password" };
  if (!email.includes("@")) return { error: "errorEmail", field: "email" };
  // The API counts characters, not UTF-16 units.
  if ([...password].length < 12) return { error: "errorShort", field: "password" };
  return null;
}

type Refused = Exclude<Extract<DonorSignupResult, { error: string }>["error"], "claimFailed">;

/** The error of an answer of the API. An email that has an account is a problem of the email field. */
export const donorProblems = {
  taken: { error: "errorTaken", field: "email" },
  invalid: { error: "errorInvalid" },
  tooMany: { error: "errorTooMany" },
  unavailable: { error: "errorUnavailable" },
} as const satisfies Record<Refused, DonorProblem>;

/** The receipt of this tab for the new account, and the local Follow of its animal (lib/follows.ts). */
export function tabReceipt({ reference, claimToken = "", campaignId }: Receipt, animalId: string): TabReceipt {
  return { reference, claimToken, campaignId, follow: isFollowing(readStoredFollows(), animalId) };
}
