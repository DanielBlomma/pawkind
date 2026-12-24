"use server";

import { timeoutMs } from "./authPost";
import { clientHeaders } from "./clientHeaders";
import { ownPath } from "./ownCampaign";
import { isShareKit, type ShareKit } from "./shareKit";
import { sessionHeaders } from "./session";

/**
 * One read of the Share kit of a published campaign (B-139). The first read starts its job. retry: "Try again" runs a
 * failed job again. null: no answer, an error (also 409 and 429) or a bad body.
 */
export async function fetchShareKit(shelterId: string, id: string, retry: boolean): Promise<ShareKit | null> {
  try {
    const headers = { ...(await sessionHeaders()), ...(await clientHeaders()) };
    const init = { headers, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    const query = retry ? "?retry=true" : "";
    const response = await fetch(`${process.env.API_URL}${ownPath(shelterId, id)}/share-kit${query}`, init);
    const json: unknown = await response.json().catch(() => null);
    return response.ok && isShareKit(json) ? json : null;
  } catch {
    return null;
  }
}
