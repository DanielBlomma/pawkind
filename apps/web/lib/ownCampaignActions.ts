"use server";

import type { Locale } from "../i18n/routing";
import type { DraftParts } from "./draftParts";
import { ownPath, type OwnFacts, type OwnResult } from "./ownCampaign";
import { fetchOwnCampaign } from "./ownCampaignApi";
import { ownPost } from "./ownPost";

/** A new draft from the source facts (B-22). parts: the edited text of a draft of the tab, as revision 2. photo_sha256: the photo hash (B-33). */
export async function createOwnCampaign(shelterId: string, locale: Locale, facts: OwnFacts, parts?: DraftParts, photoSha256?: string) {
  return ownPost(ownPath(shelterId), { locale, facts, parts, photo_sha256: photoSha256 });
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
