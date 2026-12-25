import { useRef, useState } from "react";

import { photoCopyOf, uploadOwnPhoto } from "../../lib/ownPhoto";
import { useDashboard } from "../DashboardContext";

/** "type": the file is not a photo. "upload": the API did not keep the photo. */
export type PhotoError = "type" | "upload";

/**
 * The photo of a campaign of the own shelter (B-23, B-66). path is the photo that the API confirms, or the photo of a
 * tab draft until its move to the API. After a failed upload the editor shows the field. One photo at a time: busy is
 * true until the end of the upload.
 */
export function useOwnPhoto(initial?: string) {
  const { shelterId } = useDashboard();
  const [path, setPath] = useState(initial);
  // A ref, because a second choice can come before React renders again.
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PhotoError | null>(null);

  /** True when the API keeps the photo. */
  async function once(task: () => Promise<PhotoError | null>) {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(null);
    const failed = await task();
    setError(failed);
    running.current = false;
    setBusy(false);
    return !failed;
  }

  async function save(campaignId: string, dataUrl: string) {
    const kept = await uploadOwnPhoto(shelterId, campaignId, dataUrl);
    setPath(kept ?? undefined);
    return kept ? null : "upload";
  }

  /** Uploads the small JPEG copy (a data URL) to the campaign. */
  const upload = (campaignId: string, dataUrl: string) => once(() => save(campaignId, dataUrl));

  /** A file of the field: only a photo goes to the API. */
  const select = (campaignId: string, file: File) =>
    once(async () => {
      const dataUrl = await photoCopyOf(file);
      return dataUrl ? save(campaignId, dataUrl) : "type";
    });

  return { path, busy, error, upload, select };
}

export type OwnPhoto = ReturnType<typeof useOwnPhoto>;
