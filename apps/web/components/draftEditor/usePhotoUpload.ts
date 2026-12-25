import { useState } from "react";

import { uploadOwnPhoto, type PhotoResult } from "../../lib/ownPhoto";
import { keepPhoto } from "../../lib/pendingDraft";
import type { PendingPhoto } from "../../lib/pendingRecord";
import { useDashboard } from "../DashboardContext";
import { useOnce } from "./useOnce";

/** type: the file is not a photo. refused: the API has no photo. unknown: the API can have it, so only this photo goes again. */
export type PhotoError = "type" | "refused" | "unknown";

/** One upload at a time. The tab keeps the photo (waiting) until the API has it or refuses it. path: the photo in the API. */
export function usePhotoUpload(saved?: string) {
  const { shelterId } = useDashboard();
  const [path, setPath] = useState(saved);
  const [waiting, setWaiting] = useState<PendingPhoto | null>(null);
  const [error, setError] = useState<PhotoError | null>(null);
  const { busy, once } = useOnce();

  /** Gives false for useOnce: the page stays. */
  async function send(campaignId: string, photo: PendingPhoto) {
    setWaiting(photo);
    setError(null);
    let result: PhotoResult = { error: "unknown" };
    if (keepPhoto(shelterId, campaignId, photo)) result = await uploadOwnPhoto(shelterId, campaignId, photo);
    if ("path" in result) setPath(result.path);
    else setError(result.error);
    if ("error" in result && result.error === "unknown") return false;
    keepPhoto(shelterId, campaignId, null);
    setWaiting(null);
    return false;
  }

  return { path, waiting, error, setError, busy, once, send };
}
