"use server";

import { timeoutMs } from "./authPost";
import type { Action, Kind } from "./moderation";
import { errorOf, type DecisionResult } from "./decisionErrors";
import { sessionHeaders } from "./session";

export type { DecisionError, DecisionResult } from "./decisionErrors";

/**
 * The decision of the moderator about a shelter or a campaign in the review queue (B-26). The API checks the role
 * and the reason; this action only sends them with the session cookie. cause: the type of help of an approval (B-66).
 */
export async function decide(kind: Kind, id: string, action: Action, reason?: string, cause?: string): Promise<DecisionResult> {
  const headers = { ...(await sessionHeaders()), "Content-Type": "application/json" };
  const body = action === "reject" ? JSON.stringify({ reason }) : cause ? JSON.stringify({ cause }) : undefined;
  const url = `${process.env.API_URL}/moderation/${kind}s/${encodeURIComponent(id)}/${action}`;
  try {
    const init = { method: "POST", headers, body, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    const response = await fetch(url, init);
    return response.status === 204 ? "ok" : await errorOf(response);
  } catch {
    return "unavailable";
  }
}
