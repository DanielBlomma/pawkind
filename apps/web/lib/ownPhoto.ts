import { isPhotoFile } from "./newCampaign";
import { ownPath } from "./ownCampaign";
import { photoDataUrl } from "./photoDataUrl";

/** The address of a photo of an own campaign for the editor: the web forwards it to the API (app/api/shelters). */
export const ownPhotoPath = (shelterId: string, campaignId: string, photoId: string) =>
  `/api${ownPath(shelterId, campaignId)}/photos/${encodeURIComponent(photoId)}`;

/** The first photo of a new campaign: a retry with the same key keeps one photo (B-180). photo_sha256: of the file (B-33). */
export type FirstPhoto = { key: string; photo_sha256?: string };

/**
 * Uploads the small JPEG copy of a photo (a data URL, lib/photoDataUrl.ts) to a campaign of the own shelter (B-23). The
 * result is the address of the photo that the API keeps, or null when the API does not keep it.
 */
export async function uploadOwnPhoto(shelterId: string, campaignId: string, dataUrl: string, first?: FirstPhoto): Promise<string | null> {
  try {
    const body = new FormData();
    body.append("file", await (await fetch(dataUrl)).blob(), "photo.jpg");
    for (const [name, value] of Object.entries(first ?? {})) if (value) body.append(name, value);
    const response = await fetch(`/api${ownPath(shelterId, campaignId)}/photos`, { method: "POST", body });
    const photo = await response.json().catch(() => null);
    return response.ok && typeof photo?.id === "string" ? ownPhotoPath(shelterId, campaignId, photo.id) : null;
  } catch {
    return null; // No network: the API keeps no photo, and the editor shows the photo field.
  }
}

/** The small JPEG copy of a photo file (lib/photoDataUrl.ts), or null when the file is not a photo that the browser reads. */
export async function photoCopyOf(file: File): Promise<string | null> {
  return isPhotoFile(file) ? await photoDataUrl(file).catch(() => null) : null;
}
