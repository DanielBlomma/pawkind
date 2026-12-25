import type { Locale } from "../i18n/routing";
import type { OwnError } from "./ownCampaign";
import { createOwnCampaign } from "./ownCampaignActions";
import { ownFacts } from "./ownCampaignMap";
import { uploadOwnPhoto } from "./ownPhoto";
import type { DoneDraft, PendingDraft } from "./pendingDraft";

/**
 * storage: the tab cannot keep the next answer, so the request stops. photo: the API has the draft and can have its photo.
 * photoRefused: the API has the draft and no photo, so the shelter can select another photo.
 */
export type CreateError = OwnError | "storage" | "photo" | "photoRefused";
/** Keeps the request with the next answer in the tab. False when the storage fails. */
type Keep = (pending: PendingDraft | DoneDraft) => boolean;

/** Makes the draft in the API, then uploads its photo. A retry goes on after the last sure answer. Gives the id. */
export async function createDraft(shelterId: string, page: Locale, request: PendingDraft, keep: Keep): Promise<{ id: string } | { error: CreateError }> {
  const { key, draft } = request;
  if (!keep(request)) return { error: "storage" };
  let { id } = request;
  if (!id) {
    const body = { key, locale: draft.locale ?? page, facts: ownFacts(draft) };
    // A server action rejects when the browser cannot reach the web server.
    const made = await createOwnCampaign(shelterId, body).catch(() => ({ error: "unavailable" }) as const);
    if ("error" in made) return { error: made.error };
    id = made.campaign.id;
  }
  // From here the API can have the photo, until it refuses the file.
  if (!keep({ ...request, id, sent: true })) return { error: "storage" };
  const photo = await uploadOwnPhoto(shelterId, id, draft.photo, draft.photoSha256);
  if ("error" in photo && photo.error === "unknown") return { error: "photo" };
  if ("error" in photo) return keep({ key, draft, id }), { error: "photoRefused" };
  return keep({ done: id }) ? { id } : { error: "storage" };
}
