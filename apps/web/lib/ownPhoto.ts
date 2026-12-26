import { isPhotoFile } from "./newCampaign";
import { ownPath } from "./ownCampaign";
import type { PendingPhoto } from "./pendingRecord";
import { photoDataUrl } from "./photoDataUrl";

/** The address of a photo of an own campaign for the editor: the web forwards it to the API (app/api/shelters). */
export const ownPhotoPath = (shelterId: string, campaignId: string, photoId: string) =>
  `/api${ownPath(shelterId, campaignId)}/photos/${encodeURIComponent(photoId)}`;

/** refused: the API has no photo and does not accept this file. unknown: not sure. */
export type PhotoResult = { path: string } | { error: "refused" | "unknown" };

/**
 * Uploads the first photo, a small JPEG copy (a data URL, lib/photoDataUrl.ts), of a campaign of the own shelter (B-23),
 * with the hash of its file (B-33). When the API has a first photo already, for example after a lost answer, it gives
 * its address (B-180).
 */
export async function uploadOwnPhoto(shelterId: string, campaignId: string, { photo: dataUrl, photoSha256 }: PendingPhoto): Promise<PhotoResult> {
  try {
    const body = new FormData();
    body.append("file", await (await fetch(dataUrl)).blob(), "photo.jpg");
    body.append("first", "true");
    if (photoSha256) body.append("photo_sha256", photoSha256);
    const response = await fetch(`/api${ownPath(shelterId, campaignId)}/photos`, { method: "POST", body });
    const photo = await response.json().catch(() => null);
    if (response.ok && typeof photo?.id === "string") return { path: ownPhotoPath(shelterId, campaignId, photo.id) };
    return { error: [413, 415, 422].includes(response.status) ? "refused" : "unknown" };
  } catch {
    return { error: "unknown" }; // No network.
  }
}

/** The small JPEG copy of a photo file (lib/photoDataUrl.ts), or null when the file is not a photo that the browser reads. */
export async function photoCopyOf(file: File): Promise<string | null> {
  return isPhotoFile(file) ? await photoDataUrl(file).catch(() => null) : null;
}
