import type { NewCampaignSpecies } from "./campaignSpecies";
import type { FactsInput } from "./newCampaign";
import { isNewCampaign, type NewCampaign } from "./newCampaignStore";

/** The facts and the photo of the form. */
export type NewDraft = Omit<NewCampaign, "id">;
/** A create request of the form that has no sure answer yet. key: a retry with it gives the same draft (B-180). */
export type PendingDraft = { key: string; draft: NewDraft };

const keyOf = (shelterId: string) => `pawkind-pending-draft-${shelterId}`;

/** Keeps the request in the tab, so that a reload can retry it. null: the API gave a sure answer. */
export function keepPending(shelterId: string, pending: PendingDraft | null) {
  try {
    if (pending) sessionStorage.setItem(keyOf(shelterId), JSON.stringify(pending));
    else sessionStorage.removeItem(keyOf(shelterId));
  } catch {
    return; // The browser blocks the storage or it is full: then only the page keeps the request.
  }
}

export function readPending(shelterId: string): PendingDraft | null {
  try {
    const pending = JSON.parse(sessionStorage.getItem(keyOf(shelterId)) ?? "null") as PendingDraft | null;
    return pending && isNewCampaign({ ...pending.draft, id: pending.key }) ? pending : null;
  } catch {
    return null; // No storage or no JSON: no request.
  }
}

/** The facts of the request, as step 2 keeps them. */
export function factsOf({ animalName, species, age, careNeed, target, evidenceName, evidenceType }: NewDraft): FactsInput {
  const evidence = new File([], evidenceName, { type: evidenceType });
  return { animalName, species: species as NewCampaignSpecies, age, careNeed, target: String(target), evidence };
}

/** The photo of the request, as step 1 keeps it. */
export const photoOf = ({ photo, photoSha256 }: NewDraft) => ({ file: new File([], "photo.jpg"), url: photo, sha256: photoSha256 });
