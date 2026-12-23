import { useState } from "react";

import { isPhotoFile } from "../../lib/newCampaign";
import { uploadOwnPhoto } from "../../lib/ownPhoto";
import { photoDataUrl } from "../../lib/photoDataUrl";
import { useDashboard } from "../DashboardContext";

/** "type": the file is not a photo. "upload": the API did not keep the photo. */
export type PhotoError = "type" | "upload";

/**
 * The photo of a campaign of the own shelter (B-23, B-66). path is the photo that the API confirms, or the photo of a
 * tab draft until its move to the API. After a failed upload the campaign has no photo, and the editor shows the field.
 */
export function useOwnPhoto(initial?: string) {
  const { shelterId } = useDashboard();
  const [path, setPath] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PhotoError | null>(null);

  /** Uploads the small JPEG copy (a data URL) to the campaign. */
  async function upload(campaignId: string, dataUrl: string) {
    setBusy(true);
    setError(null);
    const kept = await uploadOwnPhoto(shelterId, campaignId, dataUrl);
    setPath(kept ?? undefined);
    setError(kept ? null : "upload");
    setBusy(false);
  }

  /** A photo of the file field: only a photo file goes to the API. */
  async function select(campaignId: string, file: File) {
    const dataUrl = isPhotoFile(file) ? await photoDataUrl(file).catch(() => null) : null;
    if (dataUrl) await upload(campaignId, dataUrl);
    else setError("type");
  }

  return { path, busy, error, upload, select };
}

export type OwnPhoto = ReturnType<typeof useOwnPhoto>;
