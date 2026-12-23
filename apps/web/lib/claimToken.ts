const key = "pawkind-claim-tokens";

/**
 * The claim token of a donation (B-119): a random uuid of this browser tab for each idempotency key. The same key
 * gives the same token, so a retry sends the same token. The token is the proof that this tab made the donation, so
 * it stays in the tab storage and never goes into a URL. Without the tab storage there is no token.
 */
export function claimToken(donationKey: string): string {
  try {
    const tokens = JSON.parse(sessionStorage.getItem(key) ?? "{}") as Record<string, string>;
    tokens[donationKey] ||= crypto.randomUUID();
    sessionStorage.setItem(key, JSON.stringify(tokens));
    return tokens[donationKey];
  } catch {
    return "";
  }
}
