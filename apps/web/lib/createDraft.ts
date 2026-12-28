import type { Locale } from "../i18n/routing";
import type { Evidence } from "./evidenceFile";
import { handOverEvidence } from "./evidenceOnItsWay";
import type { OwnError } from "./ownCampaign";
import { createOwnCampaign } from "./ownCampaignActions";
import { ownFacts } from "./ownCampaignMap";
import { handOver, keepRequest } from "./pendingDraft";
import { readPending, type PendingDraft } from "./pendingRecord";

/** storage: the tab cannot keep the next step, so the request stops. */
export type CreateError = OwnError | "storage";

/**
 * Makes the draft in the API. The tab keeps the request before it goes, and the photo for the draft page after it
 * (useOwnPhoto). The evidence file waits in the memory of the page (useOwnEvidence). A retry with the same key gives the
 * same draft. Gives its id.
 */
export async function createDraft(
  shelterId: string,
  page: Locale,
  request: PendingDraft,
  evidence: Evidence,
): Promise<{ id: string } | { error: CreateError }> {
  const { key, draft } = request;
  const first = !readPending(shelterId).request;
  if (!keepRequest(shelterId, request)) return { error: "storage" };
  const body = { key, locale: draft.locale ?? page, facts: ownFacts(draft) };
  // A server action rejects when the browser cannot reach the web server.
  const made = await createOwnCampaign(shelterId, body).catch(() => ({ error: "unavailable" }) as const);
  if ("error" in made) {
    // Only a refusal of the first request proves that the API has no draft.
    if (first && made.error !== "unavailable") keepRequest(shelterId);
    return { error: made.error };
  }
  const { id } = made.campaign;
  handOverEvidence(id, evidence);
  return handOver(shelterId, id, draft) ? { id } : { error: "storage" };
}
