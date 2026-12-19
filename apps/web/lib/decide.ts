"use server";

import { timeoutMs } from "./authPost";
import type { Action, Kind } from "./moderation";
import { sessionHeaders } from "./session";

export type DecisionError = "invalid" | "notInQueue" | "incomplete" | "notFound" | "denied" | "unavailable";
export type DecisionResult = "ok" | DecisionError;

const conflicts: Record<string, DecisionError> = {
  "Not in the review queue": "notInQueue",
  "The campaign is not complete": "incomplete",
};

async function errorOf(response: Response): Promise<DecisionError> {
  if (response.status === 422) return "invalid";
  if (response.status === 404) return "notFound";
  if (response.status === 401 || response.status === 403) return "denied";
  if (response.status !== 409) return "unavailable";
  const body = await response.json().catch(() => null);
  return conflicts[body?.detail] ?? "unavailable";
}

/**
 * The decision of the moderator about a shelter or a campaign in the review queue (B-26). The API checks the role
 * and the reason; this action only sends them with the session cookie.
 */
export async function decide(kind: Kind, id: string, action: Action, reason?: string): Promise<DecisionResult> {
  const headers = { ...(await sessionHeaders()), "Content-Type": "application/json" };
  const body = action === "reject" ? JSON.stringify({ reason }) : undefined;
  const url = `${process.env.API_URL}/moderation/${kind}s/${encodeURIComponent(id)}/${action}`;
  try {
    const init = { method: "POST", headers, body, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    const response = await fetch(url, init);
    return response.status === 204 ? "ok" : await errorOf(response);
  } catch {
    return "unavailable";
  }
}
