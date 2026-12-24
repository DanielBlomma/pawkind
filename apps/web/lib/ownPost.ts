import { timeoutMs } from "./authPost";
import { clientHeaders } from "./clientHeaders";
import type { OwnResult } from "./ownCampaign";
import { isOwnCampaign } from "./ownCampaignCheck";
import { sessionHeaders } from "./session";

const needed: readonly unknown[] = ["story", "place", "photo"];
/** The known missing parts of a refused send, in the order of the API. */
const neededOf = (missing: unknown) => (Array.isArray(missing) ? missing.filter((part) => needed.includes(part)) : []);

/**
 * A POST to a campaign endpoint of the own shelter with the session cookie (lib/ownCampaignActions.ts). The API checks
 * the shelter of the member (ShelterScope). A 5xx, no answer or a bad body is "unavailable".
 */
export async function ownPost(path: string, body: unknown): Promise<OwnResult> {
  const headers = { ...(await sessionHeaders()), ...(await clientHeaders()), "Content-Type": "application/json" };
  try {
    const signal = AbortSignal.timeout(timeoutMs);
    const init = { method: "POST", headers, body: JSON.stringify(body), cache: "no-store", signal } as const;
    const response = await fetch(`${process.env.API_URL}${path}`, init);
    const json = await response.json().catch(() => null);
    if (response.ok) return isOwnCampaign(json) ? { campaign: json } : { error: "unavailable" };
    if (response.status >= 500) return { error: "unavailable" };
    if (response.status === 429) return { error: "tooMany" };
    if (json?.detail === "Campaign incomplete") return { error: "incomplete", missing: neededOf(json.missing) };
    return { error: json?.detail === "Not the newest revision" ? "stale" : "refused" };
  } catch {
    return { error: "unavailable" };
  }
}
