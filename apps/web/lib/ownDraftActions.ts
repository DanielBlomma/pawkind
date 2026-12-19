"use server";

import { timeoutMs } from "./authPost";
import { ownPath } from "./ownCampaign";
import { isAiDraft, type AiDraft } from "./ownDraft";
import { sessionHeaders } from "./session";

/** One call to the AI draft endpoint of a campaign (B-28). null: no answer, an error or a bad body. */
async function draftCall(shelterId: string, id: string, method: "GET" | "POST"): Promise<AiDraft | null> {
  try {
    const init = { method, headers: await sessionHeaders(), cache: "no-store", signal: AbortSignal.timeout(timeoutMs) } as const;
    const response = await fetch(`${process.env.API_URL}${ownPath(shelterId, id)}/draft`, init);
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
