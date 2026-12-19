import { timeoutMs } from "./authPost";
import type { OwnCampaign, OwnResult } from "./ownCampaign";
import { sessionHeaders } from "./session";

const isCampaign = (body: OwnCampaign | null) => typeof body?.id === "string" && typeof body.revision?.number === "number";

/**
 * A POST to a campaign endpoint of the own shelter with the session cookie (lib/ownCampaignActions.ts). The API checks
 * the shelter of the member (ShelterScope). A 5xx, no answer or a bad body is "unavailable".
 */
export async function ownPost(path: string, body: unknown): Promise<OwnResult> {
  const headers = { ...(await sessionHeaders()), "Content-Type": "application/json" };
  try {
    const signal = AbortSignal.timeout(timeoutMs);
    const init = { method: "POST", headers, body: JSON.stringify(body), cache: "no-store", signal } as const;
    const response = await fetch(`${process.env.API_URL}${path}`, init);
    const json = await response.json().catch(() => null);
    if (response.ok) return isCampaign(json) ? { campaign: json } : { error: "unavailable" };
    if (response.status >= 500) return { error: "unavailable" };
    return { error: json?.detail === "Not the newest revision" ? "stale" : "refused" };
  } catch {
    return { error: "unavailable" };
  }
}
