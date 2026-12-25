import type { Locale } from "../i18n/routing";
import type { OwnError } from "./ownCampaign";
import { createOwnCampaign } from "./ownCampaignActions";
import { ownFacts } from "./ownCampaignMap";
import { uploadOwnPhoto } from "./ownPhoto";
import type { PendingDraft } from "./pendingDraft";

/** photo: the API has the draft, but not its photo. */
export type CreateError = OwnError | "photo";

/** The API refused the first request, so no draft exists. After another error, a draft can exist. */
export const isSure = (error: CreateError, first: boolean) => first && error !== "unavailable" && error !== "photo";

/** Makes the draft in the API, then uploads its photo. A retry with the same key goes on with the same draft. */
export async function createDraft(shelterId: string, page: Locale, { key, draft }: PendingDraft): Promise<{ id: string } | { error: CreateError }> {
  const body = { key, locale: draft.locale ?? page, facts: ownFacts(draft), photo_sha256: draft.photoSha256 };
  // A server action rejects when the browser cannot reach the web server.
  const made = await createOwnCampaign(shelterId, body).catch(() => ({ error: "unavailable" }) as const);
  if ("error" in made) return { error: made.error };
  const { id } = made.campaign;
  return (await uploadOwnPhoto(shelterId, id, draft.photo)) ? { id } : { error: "photo" };
}
