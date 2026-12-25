import { isNewCampaign, type NewCampaign } from "./newCampaignStore";

/** The facts and the photo of the form. */
export type NewDraft = Omit<NewCampaign, "id">;
/**
 * A new campaign on its way to the API (B-180). key: a retry with it gives the same draft. id: the API has the draft.
 * sent: the API can have the photo too, so only the same photo goes again.
 */
export type PendingDraft = { key: string; draft: NewDraft; id?: string; sent?: boolean };
/** The API has the draft and its photo, and the draft page opens. */
export type DoneDraft = { done: string };

const keyOf = (shelterId: string) => `pawkind-pending-draft-${shelterId}`;

/** Keeps the request in the tab, so that a reload goes on with it. False when the browser blocks the storage or it is full. */
export function keepPending(shelterId: string, pending: PendingDraft | DoneDraft | null): boolean {
  try {
    if (pending) sessionStorage.setItem(keyOf(shelterId), JSON.stringify(pending));
    else sessionStorage.removeItem(keyOf(shelterId));
    return true;
  } catch {
    return false;
  }
}

export function readPending(shelterId: string): PendingDraft | DoneDraft | null {
  try {
    const pending = JSON.parse(sessionStorage.getItem(keyOf(shelterId)) ?? "null") as PendingDraft | DoneDraft | null;
    if (pending && "done" in pending) return pending;
    return pending && isNewCampaign({ ...pending.draft, id: pending.key }) ? pending : null;
  } catch {
    return null; // No storage or no JSON: no request.
  }
}
