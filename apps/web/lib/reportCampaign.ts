"use server";

import { timeoutMs } from "./authPost";
import { clientHeaders } from "./clientHeaders";
import type { ReportReason } from "./moderation";

export type ReportResult = "sent" | "tooMany" | "failed";

/**
 * The report of a user about a published campaign (B-26). It needs no login. The API puts the report in the review
 * queue and does not change the campaign. "sent" only for 204, and "tooMany" for the rate limit (429, B-33). A 404
 * (the campaign is not published now), all other answers and no answer give "failed".
 */
export async function reportCampaign(campaignId: string, reason: ReportReason, note: string): Promise<ReportResult> {
  const text = note.trim();
  const body = JSON.stringify(text ? { reason, note: text } : { reason });
  const url = `${process.env.API_URL}/campaigns/${encodeURIComponent(campaignId)}/reports`;
  try {
    const headers = { "Content-Type": "application/json", ...(await clientHeaders()) };
    const init = {
      method: "POST",
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    } as const;
    const response = await fetch(url, init);
    if (response.status === 429) return "tooMany";
    return response.status === 204 ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
