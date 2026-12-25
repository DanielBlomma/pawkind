import { useEffect, useEffectEvent } from "react";

import { photoCopyOf } from "../../lib/ownPhoto";
import { keepPhoto } from "../../lib/pendingDraft";
import { readPending, type PendingPhoto } from "../../lib/pendingRecord";
import { photoSha256 } from "../../lib/photoHash";
import { useDashboard } from "../DashboardContext";
import { usePhotoUpload } from "./usePhotoUpload";

/**
 * The first photo of a campaign of the API (B-23, B-66, B-180): only the editor uploads it. saved: the photo in the API. The
 * tab can have a photo on its way for this draft (id): of the form, or of an upload before a reload. Then it goes now.
 */
export function useOwnPhoto(saved?: string, id?: string) {
  const { shelterId } = useDashboard();
  const { path, waiting, error, setError, busy, once, send } = usePhotoUpload(saved);
  const upload = (campaignId: string, photo: PendingPhoto) => once(() => send(campaignId, photo));

  /** A file of the field. */
  const select = (campaignId: string, file: File) =>
    once(async () => {
      const photo = await photoCopyOf(file);
      if (photo) return send(campaignId, { photo, photoSha256: await photoSha256(file) });
      setError("type");
      return false;
    });

  const open = useEffectEvent((campaignId: string) => {
    const photo = readPending(shelterId).photos[campaignId];
    if (photo && saved) keepPhoto(shelterId, campaignId, null);
    else if (photo) void upload(campaignId, photo);
  });
  useEffect(() => {
    if (id) open(id);
  }, [id]);

  const retry = (campaignId: string) => waiting && upload(campaignId, waiting);
  return { path, shown: path ?? waiting?.photo, busy, error, upload, select, retry };
}

export type OwnPhoto = ReturnType<typeof useOwnPhoto>;
