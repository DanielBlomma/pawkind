"use server";

import type { Locale } from "../i18n/routing";
import type { DraftParts } from "./draftParts";
import { ownPath, type OwnFacts, type OwnResult } from "./ownCampaign";
import { fetchOwnCampaign } from "./ownCampaignApi";
import { ownPost } from "./ownPost";

/** key: a UUID of the browser. A second call with the same key gives the draft of the first call (B-180). */
export interface NewOwnCampaign {
  key: string;
  locale: Locale;
  facts: OwnFacts;
  /** The edited text of a draft of the tab, as revision 2. */
  parts?: DraftParts;
  /** The photo hash (B-33). */
  photo_sha256?: string;
}

/** A new draft from the source facts (B-22). */
export async function createOwnCampaign(shelterId: string, campaign: NewOwnCampaign) {
  return ownPost(ownPath(shelterId), campaign);
}

/** Each edit of a draft is a new revision. */
export async function saveOwnRevision(shelterId: string, id: string, parts: DraftParts) {
  return ownPost(`${ownPath(shelterId, id)}/revisions`, { parts });
}

/** Approve and publish the revision of the preview. When a newer revision exists, the result gives the newest. */
export async function publishOwnRevision(shelterId: string, id: string, revision: number): Promise<OwnResult> {
  const result = await ownPost(`${ownPath(shelterId, id)}/publish`, { revision });
  if (!("error" in result) || result.error !== "stale") return result;
  const newest = await fetchOwnCampaign(shelterId, id);
  return newest && newest !== "not-found" ? { error: "stale", campaign: newest } : { error: "unavailable" };
}
