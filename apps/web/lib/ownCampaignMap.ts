import type { NewCampaign } from "./newCampaignStore";
import type { OwnCampaign, OwnFacts } from "./ownCampaign";

/** The message key of each status (Shelter.status and Shelter.statusHint). */
export const ownStatusKey = { draft: "draft", in_review: "inReview", published: "published", rejected: "rejected" } as const;

/** A campaign for the editor parts. photo: the address of its first photo in the API (B-23), when it has one. */
export type EditorCampaign = Omit<NewCampaign, "photo"> & { photo?: string };

export function editorCampaign({ id, facts }: OwnCampaign): EditorCampaign {
  const { animal_name, species, age, care_need, target, evidence } = facts;
  return { id, animalName: animal_name, species, age, careNeed: care_need, target, evidenceName: evidence.name };
}

/** The facts of step 3 for the API. Without the evidence type, the API refuses them. */
export function ownFacts(draft: Omit<NewCampaign, "id">): OwnFacts {
  const { animalName, species, age, careNeed, target, evidenceName } = draft;
  const evidence = { name: evidenceName, type: draft.evidenceType ?? "" };
  return { animal_name: animalName, species, age, care_need: careNeed, target, evidence };
}
