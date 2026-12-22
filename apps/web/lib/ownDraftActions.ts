"use server";

import { timeoutMs } from "./authPost";
import { clientHeaders } from "./clientHeaders";
import { ownPath } from "./ownCampaign";
import { isAiDraft, type AiDraft } from "./ownDraft";
import { sessionHeaders } from "./session";

/** One call to the AI draft endpoint of a campaign (B-28). null: no answer, an error or a bad body. "tooMany": 429 (B-33). */
async function draftCall(shelterId: string, id: string, method: "GET" | "POST"): Promise<AiDraft | "tooMany" | null> {
  try {
    const headers = { ...(await sessionHeaders()), ...(await clientHeaders()) };
    const init = { method, headers, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    const response = await fetch(`${process.env.API_URL}${ownPath(shelterId, id)}/draft`, init);
    if (response.status === 429) return "tooMany";
    const json: unknown = await response.json().catch(() => null);
    return response.ok && isAiDraft(json) ? json : null;
  } catch {
    return null;
  }
}

/** Starts the AI draft once. A second start gives the same draft. */
export async function startOwnDraft(shelterId: string, id: string) {
  return draftCall(shelterId, id, "POST");
}

/** The state of the AI draft. */
export async function fetchOwnDraft(shelterId: string, id: string) {
  return draftCall(shelterId, id, "GET");
}
