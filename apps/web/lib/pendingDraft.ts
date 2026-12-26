import { readPending, writePending, type PendingDraft, type PendingPhoto } from "./pendingRecord";

export const keepRequest = (shelterId: string, request?: PendingDraft) => writePending(shelterId, { request });

/** null: the API has the photo, or refused it. False when the tab cannot keep it. */
export function keepPhoto(shelterId: string, id: string, photo: PendingPhoto | null): boolean {
  const photos = { ...readPending(shelterId).photos };
  if (photo) photos[id] = photo;
  else delete photos[id];
  return writePending(shelterId, { photos });
}

/** The API made the draft of the request. In one write, its photo waits for the draft page in place of the request. */
export function handOver(shelterId: string, id: string, { photo, photoSha256 }: PendingPhoto): boolean {
  const photos = { ...readPending(shelterId).photos, [id]: { photo, photoSha256 } };
  return writePending(shelterId, { request: undefined, made: id, photos });
}

/** The page of the made draft is open. */
export function endMade(shelterId: string, id: string) {
  if (readPending(shelterId).made === id) writePending(shelterId, { made: undefined });
}
