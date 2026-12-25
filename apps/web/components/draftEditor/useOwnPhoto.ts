import { useState } from "react";

import { photoCopyOf, uploadOwnPhoto } from "../../lib/ownPhoto";
import { photoSha256 } from "../../lib/photoHash";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "./useOnce";

/** type: the file is not a photo. upload: the API has no photo. unknown: the API can have the photo, so only it goes again. */
export type PhotoError = "type" | "upload" | "unknown";
type Upload = { campaignId: string; dataUrl: string; sha256?: string };

/**
 * The first photo of a campaign of the own shelter (B-23, B-66). path is the photo that the API confirms, or the photo of a
 * tab draft until its move to the API. Without it, the editor shows the photo field. One upload at a time (busy).
 */
export function useOwnPhoto(initial?: string) {
  const { shelterId } = useDashboard();
  const [path, setPath] = useState(initial);
  const [error, setError] = useState<PhotoError | null>(null);
  const [last, setLast] = useState<Upload | null>(null);
  const { busy, once } = useOnce();

  async function save(upload: Upload) {
    setError(null);
    setLast(upload);
    const kept = await uploadOwnPhoto(shelterId, upload.campaignId, upload.dataUrl, upload.sha256);
    setPath("path" in kept ? kept.path : undefined);
    if ("error" in kept) setError(kept.error === "refused" ? "upload" : "unknown");
    return false;
  }

  async function saveFile(campaignId: string, file: File) {
    setError(null);
    const dataUrl = await photoCopyOf(file);
    if (dataUrl) return save({ campaignId, dataUrl, sha256: await photoSha256(file) });
    setError("type");
    return false;
  }

  return {
    path,
    busy,
    error,
    upload: (upload: Upload) => once(() => save(upload)),
    select: (campaignId: string, file: File) => once(() => saveFile(campaignId, file)),
    retry: () => once(async () => (last ? save(last) : false)),
  };
}

export type OwnPhoto = ReturnType<typeof useOwnPhoto>;
