import type { OwnError } from "./ownCampaign";
import { createOwnCampaign } from "./ownCampaignActions";
import { ownFacts } from "./ownCampaignMap";
import { uploadOwnPhoto } from "./ownPhoto";
import type { PendingDraft } from "./pendingDraft";
import type { Locale } from "../i18n/routing";

/** photo: the API has the draft, but not its photo. storage: the tab cannot keep the request, so nothing is sent. */
export type CreateError = OwnError | "photo" | "storage";
/** After a refusal of the first request, the API has no draft. After another error, it can have one. */
export const isRefusal = (error: CreateError) => error !== "unavailable" && error !== "photo";

/** Keeps the request with the next answer in the tab. False when the storage fails. */
type Keep = (pending: PendingDraft) => boolean;

/** Makes the draft in the API, then uploads its photo. A retry goes on after the last sure answer. */
export async function createDraft(shelterId: string, page: Locale, request: PendingDraft, keep: Keep): Promise<CreateError | null> {
  const { key, draft } = request;
  if (!keep(request)) return "storage";
  let { id } = request;
  if (!id) {
    const body = { key, locale: draft.locale ?? page, facts: ownFacts(draft), photo_sha256: draft.photoSha256 };
    // A server action rejects when the browser cannot reach the web server.
    const made = await createOwnCampaign(shelterId, body).catch(() => ({ error: "unavailable" }) as const);
    if ("error" in made) return made.error;
    id = made.campaign.id;
    keep({ ...request, id });
  }
  if (!(await uploadOwnPhoto(shelterId, id, draft.photo, { key, photo_sha256: draft.photoSha256 }))) return "photo";
  keep({ ...request, id, done: true });
  return null;
}
