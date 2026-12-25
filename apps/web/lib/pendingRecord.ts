import { isNewCampaign, type NewCampaign } from "./newCampaignStore";

/** The facts and the photo of the form. */
export type NewDraft = Omit<NewCampaign, "id">;
/** A new campaign on its way to the API (B-180). A retry with the same key gives the same draft. */
export type PendingDraft = { key: string; draft: NewDraft };
/** The first photo of a draft of the API, on its way to the API. */
export type PendingPhoto = Pick<NewCampaign, "photo" | "photoSha256">;

/**
 * What the tab must still send for a shelter, so that a reload goes on with it. request: of the form. made: the draft that
 * the form made, until its page opens. photos: by the id of the draft.
 */
export interface Pending {
  request?: PendingDraft;
  made?: string;
  photos: Record<string, PendingPhoto>;
}

const keyOf = (shelterId: string) => `pawkind-pending-${shelterId}`;

export function readPending(shelterId: string): Pending {
  try {
    const { request, made, photos } = JSON.parse(sessionStorage.getItem(keyOf(shelterId)) ?? "{}") as Partial<Pending>;
    const valid = request && isNewCampaign({ ...request.draft, id: request.key });
    return { request: valid ? request : undefined, made, photos: photos ?? {} };
  } catch {
    return { photos: {} }; // No storage or no JSON: nothing to send.
  }
}

/** One write. False when the browser blocks the storage or it is full: then the record of before stays. */
export function writePending(shelterId: string, change: Partial<Pending>): boolean {
  const next = { ...readPending(shelterId), ...change };
  try {
    if (next.request || next.made || Object.keys(next.photos).length > 0) sessionStorage.setItem(keyOf(shelterId), JSON.stringify(next));
    else sessionStorage.removeItem(keyOf(shelterId));
    return true;
  } catch {
    return false;
  }
}
