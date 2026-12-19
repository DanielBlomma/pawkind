"use server";

import { timeoutMs } from "./authPost";
import type { ReportReason } from "./moderation";

/**
 * The report of a user about a published campaign (B-26). It needs no login. The API puts the report in the review
 * queue and does not change the campaign. True only for 204. A 404 (the campaign is not published now), all other
 * answers and no answer give false.
 */
export async function reportCampaign(campaignId: string, reason: ReportReason, note: string): Promise<boolean> {
  const text = note.trim();
  const body = JSON.stringify(text ? { reason, note: text } : { reason });
  const url = `${process.env.API_URL}/campaigns/${encodeURIComponent(campaignId)}/reports`;
  try {
    const headers = { "Content-Type": "application/json" };
    const init = {
      method: "POST",
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    } as const;
    const response = await fetch(url, init);
    return response.status === 204;
  } catch {
    return false;
  }
}
