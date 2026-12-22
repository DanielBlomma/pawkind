"use server";

import type { Locale } from "../i18n/routing";
import { timeoutMs } from "./authPost";
import { clientHeaders } from "./clientHeaders";
import { ownPath } from "./ownCampaign";
import { sessionHeaders } from "./session";

export type OwnUpdateResult = "ok" | "refused" | "unavailable" | "tooMany";

/**
 * "Approve and publish" of an update of the own approved shelter (B-32). The API keeps the update only with
 * approved=true and only for a published campaign of the shelter. A 5xx or no answer is "unavailable", 429 "tooMany".
 */
export async function publishOwnUpdate(shelterId: string, id: string, locale: Locale, text: string): Promise<OwnUpdateResult> {
  const headers = { ...(await sessionHeaders()), ...(await clientHeaders()), "Content-Type": "application/json" };
  const body = JSON.stringify({ locale, text, approved: true });
  try {
    const init = { method: "POST", headers, body, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    const response = await fetch(`${process.env.API_URL}${ownPath(shelterId, id)}/updates`, init);
    if (response.ok) return "ok";
    if (response.status === 429) return "tooMany";
    return response.status >= 500 ? "unavailable" : "refused";
  } catch {
    return "unavailable";
  }
}
