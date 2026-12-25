import type { Locale } from "../i18n/routing";
import type { NewCampaign } from "./newCampaignStore";
import type { OwnResult } from "./ownCampaign";
import { createOwnCampaign } from "./ownCampaignActions";
import { ownFacts } from "./ownCampaignMap";
import { uploadOwnPhoto } from "./ownPhoto";

/** The facts and the photo of the form. */
export type NewDraft = Omit<NewCampaign, "id">;

/** Makes the draft in the API, then uploads its photo. Without the photo, the draft page shows the photo field (B-66). */
export async function createDraft(shelterId: string, key: string, locale: Locale, draft: NewDraft): Promise<OwnResult> {
  const body = { key, locale, facts: ownFacts(draft), photo_sha256: draft.photoSha256 };
  // A server action rejects when the browser cannot reach the web server.
  const made: OwnResult = await createOwnCampaign(shelterId, body).catch(() => ({ error: "unavailable" }));
  if (!("error" in made)) await uploadOwnPhoto(shelterId, made.campaign.id, draft.photo);
  return made;
}
